import Layout from "../../../components/layouts/Layout/Layout"
import { adminNav } from "../../../config/navConfig";

function AdminLayout() {
  return (
    <Layout navItems={adminNav} rootPath="/admin" />
  );
}

export default AdminLayout;