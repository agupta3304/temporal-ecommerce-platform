import React, { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext'; 
export  const Logout=()=>{
    const navigate=useNavigate();
      const { logout } = useContext(AuthContext);

      useEffect(() => {
        logout();
        console.log('logout');
        navigate("/", { replace: true }); // redirect if needed
      }, [logout, navigate]);
return(

    <div>
Logging out...
    </div>
);
}