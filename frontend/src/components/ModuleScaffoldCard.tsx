import type { ReactNode } from "react";
import {
  Card,
  CardContent,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";

export interface ModuleScaffoldCardProps {
  statusLabel: string;
  phaseLabel: string;
  purpose: string;
  plannedCapabilities: readonly string[];
  contractDependencies: readonly string[];
  notes?: string;
  extra?: ReactNode;
}

export function ModuleScaffoldCard({
  statusLabel,
  phaseLabel,
  purpose,
  plannedCapabilities,
  contractDependencies,
  notes,
  extra,
}: ModuleScaffoldCardProps) {
  return (
    <Card>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip label={statusLabel} size="small" color="info" variant="outlined" />
            <Chip label={phaseLabel} size="small" variant="outlined" />
          </Stack>

          <Typography variant="body1">{purpose}</Typography>

          <Divider />

          <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
            <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h3" component="h2">
                Planned capabilities
              </Typography>
              <List dense disablePadding>
                {plannedCapabilities.map((item) => (
                  <ListItem key={item} disableGutters sx={{ py: 0.25 }}>
                    <ListItemText
                      primary={item}
                      slotProps={{ primary: { variant: "body2", color: "text.secondary" } }}
                    />
                  </ListItem>
                ))}
              </List>
            </Stack>

            <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h3" component="h2">
                Backend contract dependencies (unverified)
              </Typography>
              <List dense disablePadding>
                {contractDependencies.map((dep) => (
                  <ListItem key={dep} disableGutters sx={{ py: 0.25 }}>
                    <ListItemText
                      primary={dep}
                      slotProps={{ primary: { variant: "body2", color: "text.secondary" } }}
                    />
                  </ListItem>
                ))}
              </List>
            </Stack>
          </Stack>

          {notes ? (
            <Typography variant="caption" color="text.secondary">
              {notes}
            </Typography>
          ) : null}

          {extra}
        </Stack>
      </CardContent>
    </Card>
  );
}
