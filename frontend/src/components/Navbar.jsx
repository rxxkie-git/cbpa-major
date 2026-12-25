import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import RocketLaunchRoundedIcon from "@mui/icons-material/RocketLaunchRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import {
  alpha,
  AppBar,
  Box,
  Chip,
  IconButton,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import { Link as RouterLink, useLocation } from "react-router-dom";
import { UserButton } from "@clerk/clerk-react";
import { getDateLabel } from "../utils/formatters";
import { getRouteDetails } from "../utils/navigation";
import "./DataHubGate.css";

// Monochrome AgentGate top navigation bar.
const Navbar = ({ drawerWidth, mode, onMenuClick, onToggleTheme }) => {
  const theme = useTheme();
  const location = useLocation();
  const routeDetails = getRouteDetails(location.pathname);

  return (
    <AppBar
      position="fixed"
      color="transparent"
      elevation={0}
      sx={{
        width: { sm: `calc(100% - ${drawerWidth}px)` },
        ml: { sm: `${drawerWidth}px` },
        backgroundColor: alpha(theme.palette.background.default, 0.86),
        backdropFilter: "blur(18px)",
        borderBottom: "1px solid",
        borderColor: "divider",
        color: "text.primary",
      }}
    >
      <Toolbar
        className="dh-shell"
        style={{ colorScheme: theme.palette.mode }}
        sx={{
          minHeight: { xs: "76px", md: "84px" },
          px: { xs: 2, md: 3.5 },
          gap: 2,
        }}
      >
        <IconButton
          color="inherit"
          onClick={onMenuClick}
          edge="start"
          sx={{ display: { sm: "none" } }}
        >
          <MenuRoundedIcon />
        </IconButton>

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="h5" sx={{ fontSize: { xs: "1.15rem", md: "1.35rem" } }}>
            {routeDetails.title}
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.3, maxWidth: 720, display: { xs: "none", md: "block" } }}
          >
            {routeDetails.subtitle}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.25} alignItems="center">
          <Chip
            icon={<TuneRoundedIcon sx={{ fontSize: 16 }} />}
            label={`Mock API - ${getDateLabel()}`}
            sx={{ display: { xs: "none", lg: "inline-flex" } }}
          />

          <RouterLink
            to="/upload"
            className="dh-tap dh-tap--primary"
            style={{ height: 38, padding: "0 14px", display: "inline-flex" }}
          >
            <RocketLaunchRoundedIcon sx={{ fontSize: 16 }} />
            <span>New Upload</span>
          </RouterLink>

          <Tooltip title={mode === "light" ? "Switch to dark mode" : "Switch to light mode"}>
            <button
              type="button"
              className="dh-tap dh-tap--secondary dh-tap--icon"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
            >
              {mode === "light" ? <DarkModeRoundedIcon sx={{ fontSize: 18 }} /> : <LightModeRoundedIcon sx={{ fontSize: 18 }} />}
            </button>
          </Tooltip>
          <UserButton afterSignOutUrl="/" />
        </Stack>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
