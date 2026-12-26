import { Box, useTheme } from "@mui/material";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useSearchParams } from "react-router-dom";
import CustomerUploadTab from "../components/CustomerUploadTab";
import OrderUploadTab from "../components/OrderUploadTab";
import PageHeader from "../components/PageHeader";
import ProductUploadTab from "../components/ProductUploadTab";
import "../components/DataHubGate.css";

const DATA_STREAMS = [
  {
    id: 0,
    key: "customer",
    label: "Customer Data",
    subtitle: "Upload customer transaction files or multi-table datasets to run RFM and clustering analytics.",
  },
  {
    id: 1,
    key: "product",
    label: "Product Data",
    subtitle: "Upload product catalogs and sales files for product performance and demand forecasting.",
  },
  {
    id: 2,
    key: "orders",
    label: "Order Analytics",
    subtitle: "Upload order datasets to index purchase timestamps, fulfillment statuses, and order totals.",
  },
];

const DataHub = () => {
  const theme = useTheme();
  const [searchParams] = useSearchParams();
  const reduce = useReducedMotion();

  const tabParam = searchParams.get("tab") || "customer";
  const activeStream = DATA_STREAMS.find((s) => s.key === tabParam) || DATA_STREAMS[0];
  const tabIndex = activeStream.id;

  return (
    <Box className="dh-shell" style={{ colorScheme: theme.palette.mode }}>
      <PageHeader
        eyebrow="Data Hub"
        title={activeStream.label}
        subtitle={activeStream.subtitle}
      />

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
