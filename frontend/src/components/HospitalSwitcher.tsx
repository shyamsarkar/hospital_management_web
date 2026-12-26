import {
  Box,
  CircularProgress,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Tooltip,
  Typography,
  type SelectChangeEvent,
} from "@mui/material";
import LocalHospitalOutlinedIcon from "@mui/icons-material/LocalHospitalOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useAuth } from "@/app/providers/AuthProvider";
import { useNotification } from "@/app/providers/NotificationProvider";

const GLOBAL_SCOPE_VALUE = "__global__";

export interface HospitalSwitcherProps {
  /** Use compact layout inside the header bar, or full-width inside prompts. */
  variant?: "header" | "inline";
  labelId?: string;
}

export function HospitalSwitcher({
  variant = "header",
  labelId = "hospital-switcher-label",
}: HospitalSwitcherProps) {
  const {
    status,
    isSuperAdmin,
    selectedHospital,
    hospitals,
    hospitalsLoading,
    hospitalsError,
    isSwitchingHospital,
    switchHospital,
    refreshHospitals,
  } = useAuth();
  const { notify } = useNotification();

  if (status !== "authenticated") {
    return null;
  }

  const currentValue = selectedHospital?.id ?? (isSuperAdmin ? GLOBAL_SCOPE_VALUE : "");
  const isDisabled = isSwitchingHospital || (hospitalsLoading && hospitals.length === 0);

  const handleChange = async (event: SelectChangeEvent<string>) => {
    const rawValue = event.target.value;
    if (rawValue === "" || rawValue === currentValue) {
      return;
    }

    const nextHospitalId = rawValue === GLOBAL_SCOPE_VALUE ? null : rawValue;
    const succeeded = await switchHospital(nextHospitalId);
    if (succeeded) {
      const targetName =
        nextHospitalId === null
          ? "Global scope"
          : (hospitals.find((item) => item.id === nextHospitalId)?.name ?? "selected hospital");
      notify(`Switched context to ${targetName}.`, "success");
    } else {
      notify("Unable to switch hospital context. Please try again.", "error");
    }
  };

  const hasCurrentInList =
    selectedHospital === null || hospitals.some((item) => item.id === selectedHospital.id);

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 0.75,
        minWidth: variant === "header" ? { xs: 148, sm: 220, md: 260 } : "100%",
        maxWidth: variant === "header" ? { xs: 190, sm: 280, md: 320 } : 420,
      }}
    >
      <FormControl size="small" fullWidth disabled={isDisabled}>
        <InputLabel id={labelId}>Hospital context</InputLabel>
        <Select
          labelId={labelId}
          id={`${labelId}-select`}
          label="Hospital context"
          value={currentValue}
          onChange={(event) => void handleChange(event)}
          displayEmpty
          renderValue={(value) => {
            if (isSwitchingHospital) {
              return (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <CircularProgress size={14} />
                  <Typography variant="body2" noWrap>
                    Switching…
                  </Typography>
                </Box>
              );
            }
            if (value === GLOBAL_SCOPE_VALUE) {
              return (
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                  <PublicOutlinedIcon fontSize="small" color="primary" />
                  <Typography variant="body2" noWrap>
                    Global scope
                  </Typography>
                </Box>
              );
            }
            if (!value) {
              return (
                <Typography variant="body2" color="text.secondary" noWrap>
                  Select hospital
                </Typography>
              );
            }
            const match = hospitals.find((item) => item.id === value);
            const displayName = match?.name ?? selectedHospital?.name ?? "Unknown hospital";
            return (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                <LocalHospitalOutlinedIcon fontSize="small" color="action" />
                <Typography variant="body2" noWrap>
                  {displayName}
                </Typography>
              </Box>
            );
          }}
        >
          {isSuperAdmin ? (
            <MenuItem value={GLOBAL_SCOPE_VALUE}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <PublicOutlinedIcon fontSize="small" color="primary" />
                <Box>
                  <Typography variant="body2">Global scope</Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Platform-level administration
                  </Typography>
                </Box>
              </Box>
            </MenuItem>
          ) : null}

          {!hasCurrentInList && selectedHospital ? (
            <MenuItem value={selectedHospital.id} disabled>
              <Typography variant="body2">{selectedHospital.name} (unavailable)</Typography>
            </MenuItem>
          ) : null}

          {hospitals.map((hospital) => (
            <MenuItem key={hospital.id} value={hospital.id} disabled={!hospital.selectable}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" noWrap>
                  {hospital.name}
                  {!hospital.selectable ? " (Inactive)" : ""}
                </Typography>
                {hospital.role ? (
                  <Typography variant="caption" color="text.secondary" display="block" noWrap>
                    {hospital.role.name}
                  </Typography>
                ) : (
                  <Typography variant="caption" color="text.secondary" display="block" noWrap>
                    {hospital.status === "active" ? "Active" : "Inactive"}
                  </Typography>
                )}
              </Box>
            </MenuItem>
          ))}

          {!hospitalsLoading && hospitals.length === 0 && !isSuperAdmin ? (
            <MenuItem value="" disabled>
              <Typography variant="body2" color="text.secondary">
                No active hospitals assigned
              </Typography>
            </MenuItem>
          ) : null}
        </Select>
      </FormControl>

      {hospitalsLoading && !isSwitchingHospital ? (
        <CircularProgress size={16} aria-label="Loading hospitals" />
      ) : null}

      {hospitalsError ? (
        <Tooltip title={`${hospitalsError.message} Click to retry.`}>
          <IconButton
            size="small"
            color="error"
            aria-label="Retry loading hospitals"
            onClick={() => void refreshHospitals()}
          >
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ) : null}
    </Box>
  );
}
