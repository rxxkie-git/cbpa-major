import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import ChartCurveIcon from "./ChartCurveIcon";
import {
  Box,
  Divider,
  Drawer,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";
import {
  Analytics01Icon,
  BulbIcon,
  ChartLineData01Icon,
  CloudUploadIcon,
  DashboardSquare01Icon,
  Database01Icon,
  InformationCircleIcon,
  PackageIcon,
  PieChartIcon,
  ShoppingCart01Icon,
  Table01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import BranchedMenu from "./BranchedMenu";
import "./DataHubGate.css";

const branchedNavigationItems = [
  {
    label: "Data Hub",
    icon: Database01Icon,
    children: [
      { value: "/upload?tab=customer", label: "Customer Data", icon: UserGroupIcon },
      { value: "/upload?tab=product", label: "Product Data", icon: PackageIcon },
      { value: "/upload?tab=orders", label: "Order Analytics", icon: ShoppingCart01Icon },
      { value: "/preview", label: "Data Preview", icon: Table01Icon },
    ],
  },
  {
    label: "Customer Analytics",
    icon: Analytics01Icon,
    children: [
      { value: "/dashboard", label: "Dashboard", icon: DashboardSquare01Icon },
      { value: "/results", label: "Analysis Results", icon: PieChartIcon },
      { value: "/segments", label: "Customer Segments", icon: UserGroupIcon },
      { value: "/insights", label: "Insights", icon: BulbIcon },
    ],
  },
  {
    label: "Product Analysis",
    icon: ChartLineData01Icon,
    children: [
      { value: "/product-analysis", label: "Product Analysis", icon: ChartLineData01Icon },
      { value: "/inventory", label: "Inventory Management", icon: PackageIcon },
    ],
  },
  {
    label: "Order Analytics",
    icon: ShoppingCart01Icon,
    children: [
      { value: "/orders", label: "Orders", icon: ShoppingCart01Icon },
    ],
  },
  {
    label: "System",
    icon: InformationCircleIcon,
    children: [
      { value: "/about", label: "About", icon: InformationCircleIcon },
    ],
  },
];

const SidebarContent = ({ onNavigate }) => {
  const theme = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const isLight = theme.palette.mode === "light";
  const ink = isLight ? "#18181b" : "#fafafa";
  const muted = isLight ? "#52525b" : "#a1a1aa";
  const lineColor = isLight ? "#d4d4d8" : "#3f3f46";
  const hoverBg = isLight ? "rgba(0, 0, 0, 0.045)" : "rgba(255, 255, 255, 0.05)";
  const activeBg = isLight ? "rgba(0, 0, 0, 0.08)" : "rgba(255, 255, 255, 0.09)";

  return (
    <Box
      className="dh-shell"
      style={{ colorScheme: theme.palette.mode }}
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <Box sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: "14px",
              display: "grid",
              placeItems: "center",
              backgroundColor: ink,
              color: isLight ? "#fafafa" : "#18181b",
              boxShadow: "0 4px 14px rgba(0, 0, 0, 0.16)",
            }}
          >
            <ChartCurveIcon size={22} />
          </Box>

          <Box>
            <Typography variant="h6" sx={{ fontSize: 16, fontWeight: 700, color: ink }}>
              CBPA Studio
            </Typography>
            <Typography variant="body2" sx={{ fontSize: 12, color: muted }}>
              RFM + K-Means Intelligence
            </Typography>
          </Box>
        </Stack>
      </Box>

      <Box sx={{ px: 2.5, pb: 2 }}>
        <RouterLink
          to="/"
          onClick={onNavigate}
          className="dh-tap dh-tap--secondary"
          style={{ width: "100%", justifyContent: "flex-start", height: 40 }}
        >
          <HomeRoundedIcon sx={{ fontSize: 18 }} />
          <span>Back to Landing</span>
        </RouterLink>
      </Box>

      <Divider />

      <Box sx={{ px: 2, pt: 2 }}>
        <Typography
          variant="caption"
          sx={{ px: 1.5, color: muted, letterSpacing: 1.1, fontWeight: 700 }}
        >
          ANALYTICS WORKSPACE
        </Typography>
      </Box>

      <Box
        sx={{
          px: 2,
          py: 1.5,
          flexGrow: 1,
          overflowY: "auto",
          "&::-webkit-scrollbar": { width: "6px" },
          "&::-webkit-scrollbar-track": { background: "transparent" },
          "&::-webkit-scrollbar-thumb": {
            background: "rgba(113, 113, 122, 0.25)",
            borderRadius: "999px",
          },
        }}
      >
        <BranchedMenu
          items={branchedNavigationItems}
          defaultOpen={[0, 1, 2, 3]}
          defaultActive="/dashboard"
          activeValue={
            location.pathname === "/upload"
              ? `/upload?tab=${new URLSearchParams(location.search).get("tab") || "customer"}`
              : location.pathname
          }
          onSelect={(value) => {
            navigate(value);
            onNavigate?.();
          }}
          color={ink}
          accentColor={ink}
          mutedColor={muted}
          lineColor={lineColor}
          hoverBg={hoverBg}
          activeBg={activeBg}
          width={256}
          rowHeight={36}
          indent={38}
          trunk={14}
          radius={10}
          lineWidth={1.5}
          fontSize={13.5}
          drawDuration={400}
          foldDuration={300}
        />
      </Box>

      <Box sx={{ p: 2, mt: "auto" }}>
        <div className="dh-card">
          <div className="dh-card__inner" style={{ padding: "14px" }}>
            <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: ink }}>
              Model Health
            </Typography>
            <Typography sx={{ fontSize: 12, mt: 0.5, color: muted, lineHeight: 1.45 }}>
              Clustering confidence is stable with silhouette score above the benchmark threshold.
            </Typography>
          </div>
        </div>
      </Box>
    </Box>
  );
};

// Responsive monochrome sidebar switching between mobile drawer and desktop rail.
const Sidebar = ({ drawerWidth, mobileOpen, onDrawerClose }) => {
  const theme = useTheme();
  const drawerBg = theme.palette.mode === "light" ? "#f5f5f6" : "#141416";

  return (
    <>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onDrawerClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", sm: "none" },
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            backgroundColor: drawerBg,
          },
        }}
      >
        <SidebarContent onNavigate={onDrawerClose} />
      </Drawer>

      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: "none", sm: "block" },
          width: drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            backgroundColor: drawerBg,
          },
        }}
      >
        <SidebarContent />
      </Drawer>
    </>
  );
};

export default Sidebar;
