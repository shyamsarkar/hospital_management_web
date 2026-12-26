import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getCurrentIdentity,
  listHospitals,
  loginWithPassword,
  logoutSession,
  switchHospital as switchHospitalRequest,
} from "@/api/authApi";
import { clearApiClientContext, setTenantContextHint } from "@/api/client";
import { mapApiError, type NormalizedApiError } from "@/api/errors";
import {
  authKeys,
  cancelHospitalScopedQueries,
  clearHospitalScopedQueries,
  resetAuthAndHospitalCache,
} from "@/api/queryKeys";
import type { CurrentIdentity, HospitalDirectoryItem, HospitalSummary } from "@/api/types";
import {
  createEmptyPermissionSet,
  createPermissionSet,
  isSuperAdmin as checkIsSuperAdmin,
  type PermissionSet,
} from "@/lib/permissions";

export type AuthStatus = "restoring" | "authenticated" | "unauthenticated" | "error";

export interface LogoutOutcome {
  confirmed: boolean;
  error: NormalizedApiError | null;
}

export interface AuthContextValue {
  status: AuthStatus;
  identity: CurrentIdentity | null;
  restoreError: NormalizedApiError | null;
  hospitals: HospitalDirectoryItem[];
  hospitalsLoading: boolean;
  hospitalsError: NormalizedApiError | null;
  isSwitchingHospital: boolean;
  switchError: NormalizedApiError | null;
  isSuperAdmin: boolean;
  selectedHospital: HospitalSummary | null;
  hospitalPermissions: PermissionSet;
  globalPermissions: PermissionSet;
  login: (email: string, password: string) => Promise<CurrentIdentity>;
  logout: () => Promise<LogoutOutcome>;
  switchHospital: (hospitalId: string | null) => Promise<boolean>;
  refreshIdentity: () => Promise<CurrentIdentity | null>;
  refreshHospitals: () => Promise<void>;
  retrySessionRestore: () => Promise<void>;
  clearSwitchError: () => void;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>("restoring");
  const [identity, setIdentity] = useState<CurrentIdentity | null>(null);
  const [restoreError, setRestoreError] = useState<NormalizedApiError | null>(null);
  const [isSwitchingHospital, setIsSwitchingHospital] = useState(false);
  const [switchError, setSwitchError] = useState<NormalizedApiError | null>(null);

  const requestEpochRef = useRef(0);

  const applyUnauthenticatedState = useCallback(async () => {
    clearApiClientContext();
    await resetAuthAndHospitalCache(queryClient);
    setIdentity(null);
    setRestoreError(null);
    setSwitchError(null);
    setIsSwitchingHospital(false);
    setStatus("unauthenticated");
  }, [queryClient]);

  const executeSessionRestore = useCallback(
    async (seq: number) => {
      // Clear any stale tenant hint before asking the server for authoritative session state.
      setTenantContextHint(null);

      try {
        const current = await getCurrentIdentity();
        if (seq !== requestEpochRef.current) {
          return;
        }
        setTenantContextHint(current.hospital?.id ?? null);
        queryClient.setQueryData(authKeys.me(), current);
        setIdentity(current);
        setRestoreError(null);
        setStatus("authenticated");
      } catch (error) {
        if (seq !== requestEpochRef.current) {
          return;
        }
        const mapped = mapApiError(error);
        if (mapped.kind === "unauthorized") {
          await applyUnauthenticatedState();
          return;
        }
        setIdentity(null);
        setTenantContextHint(null);
        setRestoreError(mapped);
        setStatus("error");
      }
    },
    [applyUnauthenticatedState, queryClient],
  );

  const restoreSession = useCallback(async () => {
    const seq = ++requestEpochRef.current;
    setStatus("restoring");
    setRestoreError(null);
    await executeSessionRestore(seq);
  }, [executeSessionRestore]);

  useEffect(() => {
    const seq = ++requestEpochRef.current;
    void executeSessionRestore(seq);
    return () => {
      requestEpochRef.current += 1;
    };
  }, [executeSessionRestore]);

  const hospitalsQuery = useQuery({
    queryKey: authKeys.hospitals(),
    queryFn: async () => {
      try {
        const response = await listHospitals();
        return response.hospitals;
      } catch (error) {
        const mapped = mapApiError(error);
        if (mapped.kind === "unauthorized") {
          await applyUnauthenticatedState();
        }
        throw error;
      }
    },
    enabled: status === "authenticated",
    staleTime: 30_000,
  });

  const login = useCallback(
    async (email: string, password: string): Promise<CurrentIdentity> => {
      const seq = ++requestEpochRef.current;
      // Clear any leftover cache/hint from a previous session before signing in.
      setTenantContextHint(null);
      clearHospitalScopedQueries(queryClient);

      const nextIdentity = await loginWithPassword(email, password);
      if (seq !== requestEpochRef.current) {
        return nextIdentity;
      }

      setTenantContextHint(nextIdentity.hospital?.id ?? null);
      queryClient.setQueryData(authKeys.me(), nextIdentity);
      setIdentity(nextIdentity);
      setRestoreError(null);
      setSwitchError(null);
      setStatus("authenticated");
      await queryClient.invalidateQueries({ queryKey: authKeys.hospitals() });
      return nextIdentity;
    },
    [queryClient],
  );

  const logout = useCallback(async (): Promise<LogoutOutcome> => {
    requestEpochRef.current += 1;
    let confirmed = false;
    let logoutError: NormalizedApiError | null = null;

    try {
      await logoutSession();
      confirmed = true;
    } catch (error) {
      logoutError = mapApiError(error);
    } finally {
      await applyUnauthenticatedState();
    }

    return { confirmed, error: logoutError };
  }, [applyUnauthenticatedState]);

  const refreshIdentity = useCallback(async (): Promise<CurrentIdentity | null> => {
    const seq = ++requestEpochRef.current;
    try {
      setTenantContextHint(null);
      const current = await getCurrentIdentity();
      if (seq !== requestEpochRef.current) {
        return current;
      }
      setTenantContextHint(current.hospital?.id ?? null);
      queryClient.setQueryData(authKeys.me(), current);
      setIdentity(current);
      setStatus("authenticated");
      return current;
    } catch (error) {
      if (seq !== requestEpochRef.current) {
        return null;
      }
      const mapped = mapApiError(error);
      if (mapped.kind === "unauthorized") {
        await applyUnauthenticatedState();
        return null;
      }
      throw error;
    }
  }, [applyUnauthenticatedState, queryClient]);

  const refreshHospitals = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: authKeys.hospitals() });
  }, [queryClient]);

  const switchHospital = useCallback(
    async (hospitalId: string | null): Promise<boolean> => {
      if (status !== "authenticated" || !identity) {
        return false;
      }

      const seq = ++requestEpochRef.current;
      setIsSwitchingHospital(true);
      setSwitchError(null);

      // Cancel outstanding hospital-scoped requests before switching context.
      await cancelHospitalScopedQueries(queryClient);

      try {
        const nextIdentity = await switchHospitalRequest(hospitalId);
        if (seq !== requestEpochRef.current) {
          return false;
        }

        // Remove all cached hospital-scoped data before exposing the new identity.
        clearHospitalScopedQueries(queryClient);
        setTenantContextHint(nextIdentity.hospital?.id ?? null);
        queryClient.setQueryData(authKeys.me(), nextIdentity);
        setIdentity(nextIdentity);
        setStatus("authenticated");
        await queryClient.invalidateQueries({ queryKey: authKeys.hospitals() });
        return true;
      } catch (error) {
        if (seq !== requestEpochRef.current) {
          return false;
        }
        const mapped = mapApiError(error);
        if (mapped.kind === "unauthorized") {
          await applyUnauthenticatedState();
          return false;
        }
        setSwitchError(mapped);
        if (mapped.kind === "forbidden") {
          void queryClient.invalidateQueries({ queryKey: authKeys.hospitals() });
        }
        return false;
      } finally {
        if (seq === requestEpochRef.current) {
          setIsSwitchingHospital(false);
        }
      }
    },
    [applyUnauthenticatedState, identity, queryClient, status],
  );

  const clearSwitchError = useCallback(() => {
    setSwitchError(null);
  }, []);

  const isSuperAdmin = useMemo(() => checkIsSuperAdmin(identity), [identity]);
  const selectedHospital = identity?.hospital ?? null;

  const hospitalPermissions = useMemo<PermissionSet>(
    () =>
      identity && identity.hospital
        ? createPermissionSet(identity.permissions)
        : createEmptyPermissionSet(),
    [identity],
  );

  const globalPermissions = useMemo<PermissionSet>(
    () =>
      identity && isSuperAdmin
        ? createPermissionSet(identity.global_permissions)
        : createEmptyPermissionSet(),
    [identity, isSuperAdmin],
  );

  const hospitalsError = useMemo(
    () => (hospitalsQuery.error ? mapApiError(hospitalsQuery.error) : null),
    [hospitalsQuery.error],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      identity,
      restoreError,
      hospitals: hospitalsQuery.data ?? [],
      hospitalsLoading: hospitalsQuery.isLoading || hospitalsQuery.isFetching,
      hospitalsError,
      isSwitchingHospital,
      switchError,
      isSuperAdmin,
      selectedHospital,
      hospitalPermissions,
      globalPermissions,
      login,
      logout,
      switchHospital,
      refreshIdentity,
      refreshHospitals,
      retrySessionRestore: restoreSession,
      clearSwitchError,
    }),
    [
      clearSwitchError,
      globalPermissions,
      hospitalPermissions,
      hospitalsError,
      hospitalsQuery.data,
      hospitalsQuery.isFetching,
      hospitalsQuery.isLoading,
      identity,
      isSuperAdmin,
      isSwitchingHospital,
      login,
      logout,
      refreshHospitals,
      refreshIdentity,
      restoreError,
      restoreSession,
      selectedHospital,
      status,
      switchError,
      switchHospital,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return ctx;
}
