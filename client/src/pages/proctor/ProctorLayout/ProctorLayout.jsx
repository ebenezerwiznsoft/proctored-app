import Layout from "../../../components/layouts/Layout/Layout"
import { proctorNav } from "../../../config/navConfig";

function ProctorLayout() {
    return (
        <Layout navItems={proctorNav} rootPath="/proctor" />
    );
}

export default ProctorLayout;
