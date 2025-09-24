import React, { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu, Home, LayoutDashboard, BookOpen, LogOut } from "lucide-react";
import Logo from "@/components/Logo";
import UserAvatar from "@/components/UserAvatar";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface SideNavbarProps {
  position?: "top" | "bottom";
}

const SideNavbar: React.FC<SideNavbarProps> = ({ position = "bottom" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const navItems = [
    { label: "Home", href: "/", icon: Home },
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Notebook", href: "/notebook", icon: BookOpen },
  ];

  const handleNavigation = (href: string) => {
    if (href.startsWith("#")) {
      // Handle anchor links
      navigate("/");
      setTimeout(() => {
        const element = document.querySelector(href);
        element?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } else {
      navigate(href);
    }
    setIsOpen(false);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className={`fixed ${position === "top" ? "top-6" : "bottom-6"} left-6 z-50 shadow-lg bg-white dark:bg-gray-800`}
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 p-0">
        <div className="flex flex-col h-full">
          {/* Logo Header */}
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <Logo className="h-8" />
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 p-4">
            <ul className="space-y-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.href;

                return (
                  <li key={item.label}>
                    <button
                      onClick={() => handleNavigation(item.href)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                        isActive
                          ? "bg-eduable-50 dark:bg-eduable-900/20 text-eduable-600 dark:text-eduable-400"
                          : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      <span className="font-medium">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* User Section & Footer */}
          <div className="border-t border-gray-200 dark:border-gray-700">
            {user && (
              <div className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <UserAvatar
                    src={user.picture}
                    alt={user.full_name}
                    fallbackName={user.full_name}
                    size="md"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium dark:text-gray-100 truncate">{user.full_name || "User"}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
                  </div>
                </div>
                <Button
                  onClick={() => {
                    setIsOpen(false);
                    logout();
                  }}
                  variant="outline"
                  className="w-full gap-2"
                  size="sm"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </Button>
              </div>
            )}
            <div className="p-4 pt-2">
              <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                © 2024 Eduable. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default SideNavbar;