"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { motion, HTMLMotionProps } from "motion/react";

export interface ButtonProps extends Omit<HTMLMotionProps<"button">, "ref"> {
  variant?:
    | "default"
    | "destructive"
    | "outline"
    | "secondary"
    | "ghost"
    | "link";
  size?: "default" | "sm" | "lg" | "icon" | "icon-sm";
  icon?: React.ReactNode | React.ElementType;
}

const DefaultArrow = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z" />
  </svg>
);

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      children,
      icon,
      ...props
    },
    ref,
  ) => {
    const isIconOnly = size === "icon" || size === "icon-sm";
    const isAnimatedVariant =
      !isIconOnly && (variant === "default" || variant === "secondary");

    const variants = {
      default: "bg-background text-primary border-primary",
      destructive:
        "bg-error text-white hover:bg-error/90 shadow-sm border-transparent",
      outline:
        "border border-border bg-transparent hover:bg-surface text-foreground",
      secondary: "bg-background text-secondary border-secondary",
      ghost:
        "hover:bg-surface text-muted hover:text-foreground border-transparent",
      link: "text-primary underline-offset-4 hover:underline border-transparent",
    };

    const sizes = {
      default: "h-12 px-6 py-3",
      sm: "h-9 rounded-full px-3",
      lg: "h-14 rounded-full px-8",
      icon: "h-10 w-10 p-0 shrink-0 rounded-full",
      "icon-sm": "h-7 w-7 p-0 shrink-0 rounded-full",
    };

    const baseStyles =
      "relative inline-flex items-center justify-center whitespace-nowrap rounded-full text-sm font-medium ring-offset-background transition-all duration-500 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer overflow-hidden border-2 group active:scale-95 active:duration-75";

    const renderStaticIcon = () => {
      if (!icon) return null;
      if (React.isValidElement(icon)) {
        const element = icon as React.ReactElement<{ className?: string }>;
        return React.cloneElement(element, {
          className: cn("w-4 h-4 shrink-0", element.props.className),
        });
      }
      const IconComponent = icon as React.ElementType;
      return <IconComponent className="w-4 h-4 shrink-0" />;
    };

    if (isAnimatedVariant) {
      const circleColor = variant === "default" ? "bg-primary" : "bg-secondary";
      const iconColorClass =
        variant === "default" ? "text-primary" : "text-secondary";
      const isSmall = size === "sm";
      const iconSizeClass = isSmall ? "w-4 h-4" : "w-6 h-6";
      const leftPosClass = isSmall
        ? "-left-1/4 group-hover:left-3"
        : "-left-1/4 group-hover:left-4";
      const rightPosClass = isSmall
        ? "right-3 group-hover:-right-1/4"
        : "right-4 group-hover:-right-1/4";
      const textShiftClass = isSmall
        ? "-translate-x-2.5 group-hover:translate-x-2.5 px-1"
        : "-translate-x-3 group-hover:translate-x-3 px-2";

      const renderIcon = (extraClasses: string) => {
        if (React.isValidElement(icon)) {
          const element = icon as React.ReactElement<{ className?: string }>;
          return React.cloneElement(element, {
            className: cn(element.props.className, extraClasses),
          });
        }
        if (icon) {
          const IconComponent = icon as React.ElementType;
          return <IconComponent className={extraClasses} />;
        }
        return <DefaultArrow className={extraClasses} />;
      };

      return (
        <motion.button
          ref={ref}
          className={cn(
            baseStyles,
            variants[variant],
            sizes[size],
            isSmall && "px-7",
            "hover:shadow-[0_0_0_12px_transparent] hover:border-transparent",
            className,
          )}
          {...props}
        >
          {renderIcon(
            cn(
              "absolute z-10 transition-all duration-500 ease-out",
              iconSizeClass,
              leftPosClass,
              iconColorClass,
              "group-hover:text-primary-foreground",
            ),
          )}

          {/* Text Content */}
          <span
            className={cn(
              "relative z-10 transition-transform duration-500 ease-out group-hover:text-primary-foreground font-semibold flex items-center gap-2",
              textShiftClass,
            )}
          >
            {children as React.ReactNode}
          </span>

          {/* Expanding Background Circle */}
          <span
            className={cn(
              "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full opacity-0 transition-all duration-300 ease-out",
              "group-hover:w-full group-hover:h-75 group-hover:opacity-100",
              circleColor,
            )}
          />

          {/* Right Arrow (visible initially, goes right on hover) */}
          {renderIcon(
            cn(
              "absolute z-10 transition-all duration-500 ease-out",
              iconSizeClass,
              rightPosClass,
              iconColorClass,
            ),
          )}
        </motion.button>
      );
    }

    // Standard button for non-animated variants and icon-only buttons
    return (
      <motion.button
        ref={ref}
        className={cn(
          baseStyles,
          isIconOnly ? "gap-0 border-transparent" : "gap-1.5 border-transparent",
          "rounded-full hover:shadow-md",
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      >
        {renderStaticIcon()}
        {children as React.ReactNode}
      </motion.button>
    );
  },
);
Button.displayName = "Button";

export { Button };
