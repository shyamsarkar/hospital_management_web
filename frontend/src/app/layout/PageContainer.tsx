import type { ReactNode } from "react";
import { Box } from "@mui/material";

export interface PageContainerProps {
  children: ReactNode;
  maxWidth?: number | string;
}

export function PageContainer({ children, maxWidth = 1360 }: PageContainerProps) {
  return (
    <Box
      sx={{
        width: "100%",
        maxWidth,
        mx: "auto",
        px: { xs: 2, sm: 3, md: 4 },
        py: { xs: 2.5, sm: 3.5 },
        minWidth: 0,
      }}
    >
      {children}
    </Box>
  );
}
