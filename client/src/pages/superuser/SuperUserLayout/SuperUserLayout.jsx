import React, { useEffect } from 'react';
import Layout from "../../../components/layouts/Layout/Layout"
import { superUserNav } from "../../../config/navConfig";
import { useBranding } from "../../../context/BrandingContext";

function SuperUserLayout() {
    return (
        <Layout navItems={superUserNav} rootPath="/superuser" />
    );
}

export default SuperUserLayout;
