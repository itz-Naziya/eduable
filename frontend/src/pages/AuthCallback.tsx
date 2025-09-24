import React, { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

const AuthCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  useEffect(() => {
    const token = searchParams.get("token");
    const error = searchParams.get("error");

    // Check if this is a popup window
    const isPopup = window.opener && window.opener !== window;

    if (error) {
      console.error("Authentication error:", error);
      if (isPopup) {
        // Send error message to parent window
        window.opener.postMessage({ type: 'AUTH_ERROR', error }, window.location.origin);
        window.close();
      } else {
        navigate("/login");
      }
      return;
    }

    if (token) {
      if (isPopup) {
        // Send token to parent window
        window.opener.postMessage({ type: 'AUTH_SUCCESS', token }, window.location.origin);
        window.close();
      } else {
        // Normal redirect flow
        login(token);
      }
    } else {
      if (isPopup) {
        window.close();
      } else {
        navigate("/login");
      }
    }
  }, [searchParams, login, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-eduable-500" />
        <p className="text-lg font-medium">Authenticating...</p>
        <p className="text-sm text-gray-500 mt-2">Please wait while we log you in</p>
        <p className="text-xs text-gray-400 mt-4">This window should close automatically</p>
      </div>
    </div>
  );
};

export default AuthCallback;