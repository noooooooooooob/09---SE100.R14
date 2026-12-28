-- Spring Boot owns access to these tables. Supabase browser roles need no grants.
DO $$
DECLARE
    api_role text;
    app_tables constant text := '
        public."BACSI", public."BAOCAOTHONGKE", public."CAKHAM", public."CANHBAO",
        public."CHIDINHGOIKHAM", public."CHITIETDONTHUOC", public."CHITIEUKHAM", public."DANHMUCCHIDINH",
        public."DINHMUCBACSI", public."DONTHUOC", public."DOTGIAMDINH", public."GOIKHAM",
        public."HOSOCHUYENTUYEN", public."KETQUACANLAMSANG", public."KETQUAGIAMDINH",
        public."LICHSUTIEMCHUNG", public."LICHTAIKHAM", public."MACHIASHARE", public."NGUOIDAN",
        public."NGUOIDUNG", public."PHIENDANGNHAP", public."PHIEUDANGKY", public."PHIEUKHAM",
        public."QUANLY", public."QUYETTOAN", public."SINHHIEU", public."SOSUCKHOE", public."TAIKHOAN",
        public."THAMSO", public."THEBHYT", public."THONGTINYTE", public."THUOCBHYT", public."TRAMYTE"';
BEGIN
    FOR api_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated')
    LOOP
        EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE %s FROM %I', app_tables, api_role);
        EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL PRIVILEGES ON TABLES FROM %I', api_role);
    END LOOP;
END
$$;
