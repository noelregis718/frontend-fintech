import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ArrowRight } from "lucide-react";

const navItems = [
  { label: "Features", path: "/features" },
  { label: "Pricing", path: "/pricing" },
  { label: "Contact", path: "/contact" },
  { label: "About", path: "/about" },
];

const Navbar1 = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  const toggleMenu = () => setIsOpen((prev) => !prev);

  const handleNavigate = (path) => {
    navigate(path);
    setIsOpen(false);
  };

  return (
    <div className="flex justify-center w-full py-6 px-4">
      <div className="flex items-center pl-2 pr-3 py-3 bg-white rounded-2xl shadow-md border border-gray-100 w-full max-w-[55.5rem] relative z-10 translate-x-[0.25rem]">
        <button
          type="button"
          onClick={() => handleNavigate("/")}
          className="flex items-center focus:outline-none flex-shrink-0"
        >
          <motion.div
            className="w-12 h-12 rounded-full flex items-center justify-center mr-1.5 overflow-hidden"
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.25 }}
          >
            <img src="/ankfin-logo.png" alt="AnkFin" className="w-10 h-10 object-contain" />
          </motion.div>
          <span className="text-3xl font-semibold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">AnkFin</span>
        </button>

        <nav className="hidden md:flex items-center space-x-8 absolute left-[calc(50%-0.25rem)] transform -translate-x-1/2">
          {navItems.map((item) => {
            const isActive = currentPath === item.path;
            return (
              <motion.button
                key={item.label}
                type="button"
                onClick={() => handleNavigate(item.path)}
                className={`text-sm font-medium transition-colors ${isActive
                  ? "text-purple-600 font-semibold"
                  : "text-gray-800 hover:text-purple-600"
                  }`}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                whileHover={{ scale: 1.05 }}
              >
                {item.label}
              </motion.button>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center space-x-1 ml-auto">
          <motion.button
            type="button"
            onClick={() => handleNavigate("/signup?tab=signin")}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            whileHover={{ scale: 1.05 }}
          >
            Sign In
          </motion.button>
          <motion.button
            type="button"
            onClick={() => handleNavigate("/signup?tab=signup")}
            className="inline-flex items-center justify-center px-5 py-2 text-sm bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-xl hover:from-purple-700 hover:to-purple-900 transition-all gap-2 shadow-lg hover:shadow-xl"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            whileHover={{ scale: 1.05 }}
          >
            Get Started
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </div>

        <motion.button
          type="button"
          className="md:hidden flex items-center ml-auto"
          onClick={toggleMenu}
          whileTap={{ scale: 0.92 }}
        >
          <Menu className="h-6 w-6 text-gray-900" />
        </motion.button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed inset-0 bg-white z-50 pt-24 px-6 md:hidden"
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 240 }}
          >
            <motion.button
              type="button"
              className="absolute top-6 right-6 p-2"
              onClick={toggleMenu}
              whileTap={{ scale: 0.9 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
            >
              <X className="h-6 w-6 text-gray-900" />
            </motion.button>

            <div className="flex flex-col space-y-6">
              {navItems.map((item, index) => {
                const isActive = currentPath === item.path;
                return (
                  <motion.button
                    key={item.label}
                    type="button"
                    onClick={() => handleNavigate(item.path)}
                    className={`text-base font-medium text-left ${isActive
                      ? "text-purple-600 font-semibold"
                      : "text-gray-900"
                      }`}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: index * 0.08 + 0.08 }}
                  >
                    {item.label}
                  </motion.button>
                );
              })}

              <motion.button
                type="button"
                onClick={() => handleNavigate("/signup?tab=signin")}
                className="inline-flex items-center justify-center w-full px-5 py-3 text-base text-gray-900 border border-gray-200 rounded-full"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ delay: 0.4 }}
              >
                Sign In
              </motion.button>
              <motion.button
                type="button"
                onClick={() => handleNavigate("/signup?tab=signup")}
                className="inline-flex items-center justify-center w-full px-5 py-3 text-base text-white bg-gradient-to-r from-purple-600 to-purple-800 rounded-full hover:from-purple-700 hover:to-purple-900 transition-all gap-2 shadow-lg hover:shadow-xl"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ delay: 0.5 }}
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export { Navbar1 };
