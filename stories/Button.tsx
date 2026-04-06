import MuiButton from "@mui/material/Button";

export interface ButtonProps {
  /** Variante principal (contained) vs secundaria (outlined) */
  primary?: boolean;
  /** Color de fondo personalizado (solo para demos; en producto preferir theme) */
  backgroundColor?: string;
  size?: "small" | "medium" | "large";
  label: string;
  onClick?: () => void;
  /** Utilidades Tailwind en el root del botón (ver historia “TailwindUtility”) */
  className?: string;
}

export function Button({
  primary = false,
  size = "medium",
  backgroundColor,
  label,
  className,
  onClick,
  ...props
}: ButtonProps) {
  return (
    <MuiButton
      variant={primary ? "contained" : "outlined"}
      color="primary"
      size={size}
      onClick={onClick}
      className={className}
      sx={
        backgroundColor
          ? {
              bgcolor: backgroundColor,
              "&:hover": { bgcolor: backgroundColor, opacity: 0.92 },
            }
          : undefined
      }
      {...props}
    >
      {label}
    </MuiButton>
  );
}
