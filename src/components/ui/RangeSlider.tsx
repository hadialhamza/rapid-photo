"use client";

import React from "react";

interface RangeSliderProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  className?: string;
}

export function RangeSlider({ className = "", ...props }: RangeSliderProps) {
  return (
    <input
      type="range"
      className={`accent-primary cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  );
}
