import {Navigate, useLocation} from 'react-router-dom';
import {ReactNode} from 'react';
import {useAdminContent} from '../../admin/AdminContext';

export default function ProtectedRoute({children}: { children: ReactNode }) {
    const {isAuthenticated} = useAdminContent();
    const location = useLocation();

    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{from: location.pathname}}/>;
    }

    return <>{children}</>;
}

