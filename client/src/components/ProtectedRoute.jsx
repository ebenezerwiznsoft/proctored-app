import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ allowedRole, children }) => {
  const { role } = useAuth();

  // If user is not logged in, redirect to login
  if (!role) {
    console.log("Not yet logged in");
    
    return <Navigate to="/login" replace />;
  }

  // If role doesn't match, redirect to login or fallback page
  if (role !== allowedRole) {
    console.log("Role not matching");
    
    return <Navigate to="/login" replace />;
  }

  // Otherwise render the protected component
  return children;
};

export default ProtectedRoute;
