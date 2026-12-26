SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: mh_current_hospital_id(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mh_current_hospital_id() RETURNS uuid
    LANGUAGE sql STABLE
    AS $$
  SELECT NULLIF(current_setting('app.current_hospital_id', true), '')::uuid
$$;


--
-- Name: mh_current_user_id(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mh_current_user_id() RETURNS uuid
    LANGUAGE sql STABLE
    AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid
$$;


--
-- Name: mh_is_platform_super_admin(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mh_is_platform_super_admin() RETURNS boolean
    LANGUAGE sql STABLE
    AS $$
  SELECT current_setting('app.is_platform_super_admin', true) = 'true'
$$;


--
-- Name: mh_prevent_audit_event_mutation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mh_prevent_audit_event_mutation() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  RAISE EXCEPTION 'audit_events rows are append-only and cannot be modified or deleted'
    USING ERRCODE = '42501';
END;
$$;


--
-- Name: mh_protect_role_privileges(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mh_protect_role_privileges() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF NOT mh_is_platform_super_admin() AND OLD.system THEN
      RAISE EXCEPTION 'system roles may only be deleted by a platform super-admin'
        USING ERRCODE = '42501';
    END IF;

    RETURN OLD;
  END IF;

  IF NOT mh_is_platform_super_admin()
    AND (
      (TG_OP = 'INSERT' AND NEW.system)
      OR (
        TG_OP = 'UPDATE'
        AND (
          NEW.hospital_id IS DISTINCT FROM OLD.hospital_id
          OR NEW.code IS DISTINCT FROM OLD.code
          OR NEW.system IS DISTINCT FROM OLD.system
          OR (OLD.system AND NEW.name IS DISTINCT FROM OLD.name)
          OR (OLD.system AND NEW.permissions IS DISTINCT FROM OLD.permissions)
        )
      )
    )
  THEN
    RAISE EXCEPTION 'privileged role fields may only be changed by a platform super-admin'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;


--
-- Name: mh_protect_user_global_role(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mh_protect_user_global_role() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF NOT mh_is_platform_super_admin()
    AND (
      (TG_OP = 'INSERT' AND NEW.global_role <> 'none')
      OR (TG_OP = 'UPDATE' AND NEW.global_role IS DISTINCT FROM OLD.global_role)
    )
  THEN
    RAISE EXCEPTION 'global_role may only be changed by a platform super-admin'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: ar_internal_metadata; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ar_internal_metadata (
    key character varying NOT NULL,
    value character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: audit_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    hospital_id uuid,
    event_type character varying NOT NULL,
    result character varying NOT NULL,
    source character varying NOT NULL,
    ip_address character varying,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT audit_events_result_is_supported CHECK (((result)::text = ANY (ARRAY[('success'::character varying)::text, ('failure'::character varying)::text])))
);

ALTER TABLE ONLY public.audit_events FORCE ROW LEVEL SECURITY;


--
-- Name: auth_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auth_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    hospital_id uuid,
    token_digest character varying NOT NULL,
    client_type character varying NOT NULL,
    ip_address character varying,
    user_agent character varying,
    last_used_at timestamp(6) without time zone NOT NULL,
    expires_at timestamp(6) without time zone NOT NULL,
    revoked_at timestamp(6) without time zone,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT auth_sessions_client_type_is_supported CHECK (((client_type)::text = ANY (ARRAY[('web'::character varying)::text, ('desktop'::character varying)::text])))
);

ALTER TABLE ONLY public.auth_sessions FORCE ROW LEVEL SECURITY;


--
-- Name: devices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.devices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    hospital_id uuid NOT NULL,
    facility_id uuid,
    client_device_id uuid NOT NULL,
    label character varying(120) NOT NULL,
    platform character varying(50) NOT NULL,
    application_version character varying(80) NOT NULL,
    device_epoch bigint DEFAULT 1 NOT NULL,
    status character varying DEFAULT 'pending_activation'::character varying NOT NULL,
    activated_at timestamp(6) without time zone,
    revoked_at timestamp(6) without time zone,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT devices_device_epoch_is_positive CHECK ((device_epoch > 0)),
    CONSTRAINT devices_lifecycle_timestamps_are_consistent CHECK (((((status)::text = 'pending_activation'::text) AND (activated_at IS NULL) AND (revoked_at IS NULL)) OR (((status)::text = 'active'::text) AND (activated_at IS NOT NULL) AND (revoked_at IS NULL)) OR (((status)::text = 'revoked'::text) AND (revoked_at IS NOT NULL)))),
    CONSTRAINT devices_status_is_supported CHECK (((status)::text = ANY ((ARRAY['pending_activation'::character varying, 'active'::character varying, 'revoked'::character varying])::text[])))
);

ALTER TABLE ONLY public.devices FORCE ROW LEVEL SECURITY;


--
-- Name: facilities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.facilities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    hospital_id uuid NOT NULL,
    name character varying(200) NOT NULL,
    status character varying DEFAULT 'active'::character varying NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT facilities_status_is_supported CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'inactive'::character varying])::text[])))
);

ALTER TABLE ONLY public.facilities FORCE ROW LEVEL SECURITY;


--
-- Name: hospital_memberships; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hospital_memberships (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    hospital_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role_id uuid NOT NULL,
    status character varying DEFAULT 'active'::character varying NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT hospital_memberships_status_is_supported CHECK (((status)::text = ANY (ARRAY[('active'::character varying)::text, ('inactive'::character varying)::text])))
);

ALTER TABLE ONLY public.hospital_memberships FORCE ROW LEVEL SECURITY;


--
-- Name: hospitals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hospitals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying NOT NULL,
    status character varying DEFAULT 'active'::character varying NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT hospitals_status_is_supported CHECK (((status)::text = ANY (ARRAY[('active'::character varying)::text, ('inactive'::character varying)::text])))
);

ALTER TABLE ONLY public.hospitals FORCE ROW LEVEL SECURITY;


--
-- Name: roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    hospital_id uuid NOT NULL,
    code character varying NOT NULL,
    name character varying NOT NULL,
    system boolean DEFAULT false NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    permissions jsonb DEFAULT '[]'::jsonb NOT NULL
);

ALTER TABLE ONLY public.roles FORCE ROW LEVEL SECURITY;


--
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schema_migrations (
    version character varying NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying NOT NULL,
    global_role character varying DEFAULT 'none'::character varying NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    password_digest character varying,
    CONSTRAINT users_global_role_is_supported CHECK (((global_role)::text = ANY (ARRAY[('none'::character varying)::text, ('super_admin'::character varying)::text])))
);

ALTER TABLE ONLY public.users FORCE ROW LEVEL SECURITY;


--
-- Name: ar_internal_metadata ar_internal_metadata_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ar_internal_metadata
    ADD CONSTRAINT ar_internal_metadata_pkey PRIMARY KEY (key);


--
-- Name: audit_events audit_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_events
    ADD CONSTRAINT audit_events_pkey PRIMARY KEY (id);


--
-- Name: auth_sessions auth_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_sessions
    ADD CONSTRAINT auth_sessions_pkey PRIMARY KEY (id);


--
-- Name: devices devices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_pkey PRIMARY KEY (id);


--
-- Name: facilities facilities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.facilities
    ADD CONSTRAINT facilities_pkey PRIMARY KEY (id);


--
-- Name: hospital_memberships hospital_memberships_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_memberships
    ADD CONSTRAINT hospital_memberships_pkey PRIMARY KEY (id);


--
-- Name: hospitals hospitals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospitals
    ADD CONSTRAINT hospitals_pkey PRIMARY KEY (id);


--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: index_audit_events_on_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_audit_events_on_hospital_id ON public.audit_events USING btree (hospital_id);


--
-- Name: index_audit_events_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_audit_events_on_user_id ON public.audit_events USING btree (user_id);


--
-- Name: index_auth_sessions_on_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_auth_sessions_on_hospital_id ON public.auth_sessions USING btree (hospital_id);


--
-- Name: index_auth_sessions_on_token_digest; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_auth_sessions_on_token_digest ON public.auth_sessions USING btree (token_digest);


--
-- Name: index_auth_sessions_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_auth_sessions_on_user_id ON public.auth_sessions USING btree (user_id);


--
-- Name: index_devices_on_client_device_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_devices_on_client_device_id ON public.devices USING btree (client_device_id);


--
-- Name: index_devices_on_facility_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_devices_on_facility_id ON public.devices USING btree (facility_id);


--
-- Name: index_devices_on_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_devices_on_hospital_id ON public.devices USING btree (hospital_id);


--
-- Name: index_devices_on_hospital_id_and_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_devices_on_hospital_id_and_status ON public.devices USING btree (hospital_id, status);


--
-- Name: index_devices_on_id_and_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_devices_on_id_and_hospital_id ON public.devices USING btree (id, hospital_id);


--
-- Name: index_facilities_on_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_facilities_on_hospital_id ON public.facilities USING btree (hospital_id);


--
-- Name: index_facilities_on_id_and_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_facilities_on_id_and_hospital_id ON public.facilities USING btree (id, hospital_id);


--
-- Name: index_hospital_memberships_on_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_hospital_memberships_on_hospital_id ON public.hospital_memberships USING btree (hospital_id);


--
-- Name: index_hospital_memberships_on_hospital_id_and_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_hospital_memberships_on_hospital_id_and_user_id ON public.hospital_memberships USING btree (hospital_id, user_id);


--
-- Name: index_hospital_memberships_on_role_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_hospital_memberships_on_role_id ON public.hospital_memberships USING btree (role_id);


--
-- Name: index_hospital_memberships_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_hospital_memberships_on_user_id ON public.hospital_memberships USING btree (user_id);


--
-- Name: index_roles_on_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_roles_on_hospital_id ON public.roles USING btree (hospital_id);


--
-- Name: index_roles_on_hospital_id_and_code; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_roles_on_hospital_id_and_code ON public.roles USING btree (hospital_id, code);


--
-- Name: index_roles_on_id_and_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_roles_on_id_and_hospital_id ON public.roles USING btree (id, hospital_id);


--
-- Name: index_users_on_lower_email; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_users_on_lower_email ON public.users USING btree (lower((email)::text));


--
-- Name: audit_events prevent_audit_event_mutation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER prevent_audit_event_mutation BEFORE DELETE OR UPDATE ON public.audit_events FOR EACH ROW EXECUTE FUNCTION public.mh_prevent_audit_event_mutation();


--
-- Name: roles protect_role_privileges; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER protect_role_privileges BEFORE INSERT OR DELETE OR UPDATE ON public.roles FOR EACH ROW EXECUTE FUNCTION public.mh_protect_role_privileges();


--
-- Name: users protect_user_global_role; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER protect_user_global_role BEFORE INSERT OR UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.mh_protect_user_global_role();


--
-- Name: devices devices_facility_belongs_to_hospital; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_facility_belongs_to_hospital FOREIGN KEY (facility_id, hospital_id) REFERENCES public.facilities(id, hospital_id);


--
-- Name: auth_sessions fk_rails_20c1ed490e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_sessions
    ADD CONSTRAINT fk_rails_20c1ed490e FOREIGN KEY (hospital_id) REFERENCES public.hospitals(id);


--
-- Name: hospital_memberships fk_rails_455539fc87; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_memberships
    ADD CONSTRAINT fk_rails_455539fc87 FOREIGN KEY (hospital_id) REFERENCES public.hospitals(id);


--
-- Name: auth_sessions fk_rails_4aba5b3f33; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_sessions
    ADD CONSTRAINT fk_rails_4aba5b3f33 FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: audit_events fk_rails_6d244993be; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_events
    ADD CONSTRAINT fk_rails_6d244993be FOREIGN KEY (hospital_id) REFERENCES public.hospitals(id);


--
-- Name: roles fk_rails_9ee9fc9138; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT fk_rails_9ee9fc9138 FOREIGN KEY (hospital_id) REFERENCES public.hospitals(id);


--
-- Name: hospital_memberships fk_rails_a58283421d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_memberships
    ADD CONSTRAINT fk_rails_a58283421d FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: audit_events fk_rails_d27dff91d1; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_events
    ADD CONSTRAINT fk_rails_d27dff91d1 FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: facilities fk_rails_eaec80d97b; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.facilities
    ADD CONSTRAINT fk_rails_eaec80d97b FOREIGN KEY (hospital_id) REFERENCES public.hospitals(id);


--
-- Name: devices fk_rails_fe84466b07; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT fk_rails_fe84466b07 FOREIGN KEY (hospital_id) REFERENCES public.hospitals(id);


--
-- Name: hospital_memberships hospital_memberships_role_belongs_to_hospital; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_memberships
    ADD CONSTRAINT hospital_memberships_role_belongs_to_hospital FOREIGN KEY (role_id, hospital_id) REFERENCES public.roles(id, hospital_id);


--
-- Name: audit_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;

--
-- Name: audit_events audit_events_by_context; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY audit_events_by_context ON public.audit_events USING ((public.mh_is_platform_super_admin() OR (hospital_id = public.mh_current_hospital_id()))) WITH CHECK ((public.mh_is_platform_super_admin() OR (hospital_id = public.mh_current_hospital_id())));


--
-- Name: auth_sessions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.auth_sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: auth_sessions auth_sessions_by_context; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY auth_sessions_by_context ON public.auth_sessions USING ((public.mh_is_platform_super_admin() OR (user_id = public.mh_current_user_id()))) WITH CHECK ((public.mh_is_platform_super_admin() OR (user_id = public.mh_current_user_id())));


--
-- Name: devices; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;

--
-- Name: devices devices_by_hospital_context; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY devices_by_hospital_context ON public.devices USING ((public.mh_is_platform_super_admin() OR (hospital_id = public.mh_current_hospital_id()))) WITH CHECK ((public.mh_is_platform_super_admin() OR (hospital_id = public.mh_current_hospital_id())));


--
-- Name: facilities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.facilities ENABLE ROW LEVEL SECURITY;

--
-- Name: facilities facilities_manage_by_super_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY facilities_manage_by_super_admin ON public.facilities USING (public.mh_is_platform_super_admin()) WITH CHECK (public.mh_is_platform_super_admin());


--
-- Name: facilities facilities_select_by_hospital_context; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY facilities_select_by_hospital_context ON public.facilities FOR SELECT USING ((public.mh_is_platform_super_admin() OR (hospital_id = public.mh_current_hospital_id())));


--
-- Name: hospital_memberships; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.hospital_memberships ENABLE ROW LEVEL SECURITY;

--
-- Name: hospitals; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;

--
-- Name: hospitals hospitals_delete_by_super_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY hospitals_delete_by_super_admin ON public.hospitals FOR DELETE USING (public.mh_is_platform_super_admin());


--
-- Name: hospitals hospitals_insert_by_super_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY hospitals_insert_by_super_admin ON public.hospitals FOR INSERT WITH CHECK (public.mh_is_platform_super_admin());


--
-- Name: hospitals hospitals_select_by_context; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY hospitals_select_by_context ON public.hospitals FOR SELECT USING ((public.mh_is_platform_super_admin() OR (id = public.mh_current_hospital_id())));


--
-- Name: hospitals hospitals_update_by_context; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY hospitals_update_by_context ON public.hospitals FOR UPDATE USING ((public.mh_is_platform_super_admin() OR (id = public.mh_current_hospital_id()))) WITH CHECK ((public.mh_is_platform_super_admin() OR (id = public.mh_current_hospital_id())));


--
-- Name: hospital_memberships memberships_delete_by_super_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY memberships_delete_by_super_admin ON public.hospital_memberships FOR DELETE USING (public.mh_is_platform_super_admin());


--
-- Name: hospital_memberships memberships_insert_by_super_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY memberships_insert_by_super_admin ON public.hospital_memberships FOR INSERT WITH CHECK (public.mh_is_platform_super_admin());


--
-- Name: hospital_memberships memberships_select_by_context; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY memberships_select_by_context ON public.hospital_memberships FOR SELECT USING ((public.mh_is_platform_super_admin() OR (hospital_id = public.mh_current_hospital_id()) OR (user_id = public.mh_current_user_id())));


--
-- Name: hospital_memberships memberships_update_by_super_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY memberships_update_by_super_admin ON public.hospital_memberships FOR UPDATE USING (public.mh_is_platform_super_admin()) WITH CHECK (public.mh_is_platform_super_admin());


--
-- Name: roles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

--
-- Name: roles roles_by_hospital_context; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY roles_by_hospital_context ON public.roles USING ((public.mh_is_platform_super_admin() OR (hospital_id = public.mh_current_hospital_id()))) WITH CHECK ((public.mh_is_platform_super_admin() OR (hospital_id = public.mh_current_hospital_id())));


--
-- Name: users; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

--
-- Name: users users_delete_by_super_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY users_delete_by_super_admin ON public.users FOR DELETE USING (public.mh_is_platform_super_admin());


--
-- Name: users users_insert_by_context; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY users_insert_by_context ON public.users FOR INSERT WITH CHECK ((public.mh_is_platform_super_admin() OR (public.mh_current_hospital_id() IS NOT NULL)));


--
-- Name: users users_select_by_context; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY users_select_by_context ON public.users FOR SELECT USING ((public.mh_is_platform_super_admin() OR (id = public.mh_current_user_id()) OR (EXISTS ( SELECT 1
   FROM public.hospital_memberships
  WHERE ((hospital_memberships.user_id = users.id) AND (hospital_memberships.hospital_id = public.mh_current_hospital_id()))))));


--
-- Name: users users_update_by_context; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY users_update_by_context ON public.users FOR UPDATE USING ((public.mh_is_platform_super_admin() OR (id = public.mh_current_user_id()) OR (EXISTS ( SELECT 1
   FROM public.hospital_memberships
  WHERE ((hospital_memberships.user_id = users.id) AND (hospital_memberships.hospital_id = public.mh_current_hospital_id())))))) WITH CHECK ((public.mh_is_platform_super_admin() OR (id = public.mh_current_user_id()) OR (EXISTS ( SELECT 1
   FROM public.hospital_memberships
  WHERE ((hospital_memberships.user_id = users.id) AND (hospital_memberships.hospital_id = public.mh_current_hospital_id()))))));


--
-- PostgreSQL database dump complete
--

SET search_path TO "$user", public;

INSERT INTO "schema_migrations" (version) VALUES
('20261225004000'),
('20261225003000'),
('20261225002000'),
('20261225001000'),
('20261225000000');


GRANT USAGE ON SCHEMA public TO mh_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON hospitals, users, roles, hospital_memberships TO mh_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON auth_sessions TO mh_api;
GRANT SELECT, INSERT ON audit_events TO mh_api;
GRANT SELECT, INSERT, UPDATE ON facilities, devices TO mh_api;
GRANT SELECT ON ar_internal_metadata, schema_migrations TO mh_api;
