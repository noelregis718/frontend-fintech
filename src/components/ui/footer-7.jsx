import React from "react";
import { useNavigate } from "react-router-dom";
import { FaFacebook, FaInstagram, FaLinkedin, FaTwitter } from "react-icons/fa";

const Footer7 = ({
  logo = {
    url: "/",
    src: "/ankfin-logo.png",
    alt: "Ankfin Logo",
    title: "Ankfin",
  },
  sections = [
    {
      title: "Product",
      links: [
        { name: "Features", href: "/features" },
        { name: "Pricing", href: "/pricing" },
      ],
    },
    {
      title: "Company",
      links: [
        { name: "About", href: "/about" },
        { name: "Contact", href: "/contact" },
      ],
    },
    {
      title: "Legal",
      links: [
        { name: "Privacy", href: "/privacy" },
        { name: "Terms", href: "/terms" },
        { name: "Security", href: "/security" },
      ],
    },
  ],
  description = "We're here to assist you! Whether you have a question, need guidance, or want to learn more about our AI-powered financial management solutions.",
  socialLinks = [
    { icon: <FaInstagram className="size-5" />, href: "https://www.instagram.com/ankfin.ai/", label: "Instagram" },
    { icon: <FaFacebook className="size-5" />, href: "#", label: "Facebook" },
    { icon: <FaTwitter className="size-5" />, href: "https://x.com/Ankfin_?s=20", label: "Twitter" },
    { icon: <FaLinkedin className="size-5" />, href: "https://www.linkedin.com/company/ankfin/", label: "LinkedIn" },
  ],
  copyright = "© 2025 AnkFin. All rights reserved.",
  legalLinks = [
    { name: "Terms and Conditions", href: "/terms" },
    { name: "Privacy Policy", href: "/privacy" },
  ],
}) => {
  const navigate = useNavigate();

  const handleLinkClick = (href, e) => {
    e.preventDefault();
    if (href.startsWith('/')) {
      navigate(href);
    } else {
      window.open(href, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <section className="py-8 bg-white border-t border-gray-200">
      <div className="container mx-auto max-w-7xl px-6">
        <div className="flex w-full flex-col justify-between gap-8 lg:flex-row lg:items-start">
          <div className="flex w-full flex-col gap-4 lg:max-w-md">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate(logo.url)}
                className="hover:opacity-80 transition-opacity"
              >
                <img
                  src={logo.src}
                  alt={logo.alt}
                  title={logo.title}
                  className="h-8 w-auto object-contain"
                />
              </button>
              <h2 className="text-xl font-semibold text-gray-900">{logo.title}</h2>
            </div>
            <p className="text-sm text-gray-600">
              {description}
            </p>
            <ul className="flex items-center space-x-4 text-gray-600">
              {socialLinks.map((social, idx) => (
                <li key={idx}>
                  <a
                    href={social.href}
                    aria-label={social.label}
                    onClick={(e) => handleLinkClick(social.href, e)}
                    className="cursor-pointer hover:text-gray-900 transition-colors"
                  >
                    {social.icon}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid w-full gap-8 md:grid-cols-3">
            {sections.map((section, sectionIdx) => (
              <div key={sectionIdx}>
                <h3 className="mb-4 font-semibold text-gray-900">{section.title}</h3>
                <ul className="space-y-2 text-sm text-gray-600">
                  {section.links.map((link, linkIdx) => (
                    <li key={linkIdx}>
                      <button
                        onClick={(e) => handleLinkClick(link.href, e)}
                        className="text-left hover:text-gray-900 transition-colors cursor-pointer"
                      >
                        {link.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-xs text-gray-500">{copyright}</p>
        </div>
      </div>
    </section>
  );
};

export default Footer7;

