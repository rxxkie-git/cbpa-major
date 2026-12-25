import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";
import ShoppingCartRoundedIcon from "@mui/icons-material/ShoppingCartRounded";
import { Box, useTheme } from "@mui/material";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import CustomerUploadTab from "../components/CustomerUploadTab";
import OrderUploadTab from "../components/OrderUploadTab";
import PageHeader from "../components/PageHeader";
import ProductUploadTab from "../components/ProductUploadTab";
import "../components/DataHubGate.css";

const DATA_STREAMS = [
  { id: 0, label: "Customer Analytics", icon: PeopleRoundedIcon },
  { id: 1, label: "Product Analytics", icon: Inventory2RoundedIcon },
  { id: 2, label: "Orders Analytics", icon: ShoppingCartRoundedIcon },
];

const DataHub = () => {
  const theme = useTheme();
  const [tabIndex, setTabIndex] = useState(0);
  const reduce = useReducedMotion();

  return (
    <Box className="dh-shell" style={{ colorScheme: theme.palette.mode }}>
      <PageHeader
        eyebrow="Centralized Ingestion"
        title="Data Hub"
        subtitle="Upload and manage customer transactions, product catalogs, and order datasets."
        chipLabel="3 Data Streams"
      />

      {/* AgentGate-style Segmented Switcher */}
      <div className="dh-card" style={{ marginBottom: 20 }}>
        <div role="tablist" aria-label="Data Hub streams" className="dh-tabs">
          {DATA_STREAMS.map((stream) => {
            const Icon = stream.icon;
            const active = tabIndex === stream.id;
            return (
              <button
                key={stream.id}
                type="button"
                role="tab"
                aria-selected={active}
                className="dh-tab"
                onClick={() => setTabIndex(stream.id)}
              >
                {active && (
                  <motion.div
                    layoutId="datahub-tab-pill"
                    className="dh-tab__pill"
                    transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.34, bounce: 0.14 }}
                  />
                )}
                <Icon sx={{ fontSize: 18 }} />
                <span>{stream.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tabIndex}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: reduce ? 0 : 0.18 }}
        >
          {tabIndex === 0 && <CustomerUploadTab />}
          {tabIndex === 1 && <ProductUploadTab />}
          {tabIndex === 2 && <OrderUploadTab />}
        </motion.div>
      </AnimatePresence>
    </Box>
  );
};

export default DataHub;
