import React from "react";
import haidyLogo from "../img/HaidyLogo.jpg";

export default function HaidyLogo({ size = "md", light = false }) {
  const heightClass =
    size === "lg" ? "h-20" : size === "sm" ? "h-12" : "h-16";

  return (
    <img
      src={haidyLogo}
      alt="HAIDY - هايدي"
      className={`${heightClass} w-auto object-contain select-none ${
        light ? "brightness-0 invert" : "mix-blend-multiply"
      }`}
    />
  );
}
