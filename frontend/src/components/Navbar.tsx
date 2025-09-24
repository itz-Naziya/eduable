
import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Menu, X, Sun, Moon } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
    // Prevent background scrolling when menu is open
    document.body.style.overflow = !isMenuOpen ? 'hidden' : '';
  };

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
    
    // Close mobile menu if open
    if (isMenuOpen) {
      setIsMenuOpen(false);
      document.body.style.overflow = '';
    }
  };

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 py-2 sm:py-3 md:py-4 transition-all duration-300",
        isScrolled
          ? "bg-white/80 dark:bg-gray-900/80 backdrop-blur-md shadow-sm"
          : "bg-transparent"
      )}
    >
      <div className="container flex items-center px-4 sm:px-6 lg:px-8">
        <a
          href="#"
          className="flex items-center space-x-2"
          onClick={(e) => {
            e.preventDefault();
            scrollToTop();
          }}
          aria-label="Eduable"
        >
          <Logo className="h-7 sm:h-8" />
        </a>

        {/* Desktop Navigation - all the way to the right */}
        <nav className="hidden md:flex items-center space-x-8 ml-auto">
          <a
            href="/"
            className="nav-link text-gray-700 dark:text-gray-300 hover:text-eduable-500 dark:hover:text-eduable-400 transition-colors"
          >
            Home
          </a>
          {isAuthenticated && (
            <>
              <Link to="/dashboard" className="nav-link text-gray-700 dark:text-gray-300 hover:text-eduable-500 dark:hover:text-eduable-400 transition-colors">Dashboard</Link>
              <Link to="/notebook" className="nav-link text-gray-700 dark:text-gray-300 hover:text-eduable-500 dark:hover:text-eduable-400 transition-colors">+ Notebook</Link>
            </>
          )}

          <Button
            onClick={toggleTheme}
            variant="ghost"
            size="icon"
            aria-label="Toggle dark mode"
            className="text-gray-700 dark:text-gray-300 hover:text-eduable-500 dark:hover:text-eduable-400"
          >
            {theme === "light" ? (
              <Moon className="h-5 w-5" />
            ) : (
              <Sun className="h-5 w-5" />
            )}
          </Button>

          {isAuthenticated ? (
            <Button
              onClick={logout}
              variant="outline"
              className="ml-2"
            >
              Logout
            </Button>
          ) : (
            <Button
              onClick={() => navigate("/login")}
              className="ml-2"
            >
              Sign In
            </Button>
          )}
        </nav>

        {/* Mobile menu button and theme toggle */}
        <div className="flex md:hidden items-center ml-auto gap-2">
          <Button
            onClick={toggleTheme}
            variant="ghost"
            size="icon"
            aria-label="Toggle dark mode"
            className="text-gray-800 dark:text-white"
          >
            {theme === "light" ? (
              <Moon className="h-5 w-5" />
            ) : (
              <Sun className="h-5 w-5" />
            )}
          </Button>
          <button
            className="text-gray-800 dark:text-white p-2 focus:outline-none"
            onClick={toggleMenu}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation - improved for better touch experience */}
      <div className={cn(
        "fixed inset-0 z-40 bg-white dark:bg-gray-900 flex flex-col pt-20 px-6 md:hidden transition-all duration-300 ease-in-out",
        isMenuOpen ? "opacity-100 translate-x-0" : "opacity-0 translate-x-full pointer-events-none"
      )}>
        <nav className="flex flex-col space-y-4 items-center mt-8">
          <a
            href="/"
            className="text-xl font-medium py-3 px-6 w-full text-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-800 dark:text-gray-200"
            onClick={() => {
              setIsMenuOpen(false);
              document.body.style.overflow = '';
            }}
          >
            Home
          </a>

          {isAuthenticated && (
            <>
              <Link
                to="/dashboard"
                className="text-xl font-medium py-3 px-6 w-full text-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-800 dark:text-gray-200"
                onClick={() => {
                  setIsMenuOpen(false);
                  document.body.style.overflow = '';
                }}
              >
                Dashboard
              </Link>
              <Link
                to="/notebook"
                className="text-xl font-medium py-3 px-6 w-full text-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-800 dark:text-gray-200"
                onClick={() => {
                  setIsMenuOpen(false);
                  document.body.style.overflow = '';
                }}
              >
                + Notebook
              </Link>
            </>
          )}

          <div className="pt-8 w-full">
            {isAuthenticated ? (
              <Button
                onClick={() => {
                  logout();
                  setIsMenuOpen(false);
                  document.body.style.overflow = '';
                }}
                variant="outline"
                className="w-full"
              >
                Logout
              </Button>
            ) : (
              <Button
                onClick={() => {
                  navigate("/login");
                  setIsMenuOpen(false);
                  document.body.style.overflow = '';
                }}
                className="w-full"
              >
                Sign In
              </Button>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
