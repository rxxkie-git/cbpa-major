import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/**
 * Animated branched tree menu with outer section rail, full-trunk active path,
 * and re-triggered draw animation whenever the active item changes.
 */
const BranchedMenu = ({
  items = [],
  defaultOpen = [0],
  defaultActive = null,
  activeValue,
  onSelect,
  color = "#f5f5f5",
  accentColor = "#f5f5f5",
  lineColor = "#3f3f46",
  mutedColor = "#a1a1aa",
  hoverBg = "rgba(255, 255, 255, 0.05)",
  activeBg = "rgba(255, 255, 255, 0.09)",
  width = 240,
  rowHeight = 36,
  indent = 40,
  trunk = 14,
  radius = 10,
  lineWidth = 1.5,
  fontSize = 14,
  drawDuration = 400,
  foldDuration = 300,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [openGroups, setOpenGroups] = useState(() => new Set(defaultOpen));
  const [internalActive, setInternalActive] = useState(defaultActive);

  const currentActive = activeValue !== undefined ? activeValue : internalActive;

  // Auto-open the group containing the active route when controlled activeValue changes.
  useEffect(() => {
    if (!currentActive) return;
    const matchIndex = items.findIndex(
      (group) =>
        Array.isArray(group.children) &&
        group.children.some((child) => child.value === currentActive)
    );
    if (matchIndex !== -1) {
      setOpenGroups((prev) => {
        if (prev.has(matchIndex)) return prev;
        const next = new Set(prev);
        next.add(matchIndex);
        return next;
      });
    }
  }, [currentActive, items]);

  const toggleGroup = (index) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const handleSelect = (child) => {
    if (activeValue === undefined) {
      setInternalActive(child.value);
    }
    onSelect?.(child.value, child);
  };

  const drawSeconds = prefersReducedMotion ? 0 : drawDuration / 1000;
  const foldSeconds = prefersReducedMotion ? 0 : foldDuration / 1000;
  const railOffset = 12;

  return (
    <nav
      aria-label="Workspace navigation"
      style={{
        position: "relative",
        width: typeof width === "number" ? `${width}px` : width,
        maxWidth: "100%",
        paddingLeft: railOffset,
        userSelect: "none",
      }}
    >
      {/* Continuous outer vertical rail */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 2,
          top: 6,
          bottom: 6,
          width: lineWidth,
          background: `linear-gradient(to bottom, ${lineColor} 0%, ${lineColor} 88%, transparent 100%)`,
          borderRadius: 999,
        }}
      />

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {items.map((group, groupIndex) => {
          const children = Array.isArray(group.children) ? group.children : [];
          const isOpen = openGroups.has(groupIndex);
          const activeChildIndex = children.findIndex((c) => c.value === currentActive);
          const hasActiveChild = activeChildIndex !== -1;
          const svgHeight = children.length * rowHeight;
          const x0 = trunk;
          const xEnd = indent - 8;
          const r = Math.min(radius, Math.max(2, (xEnd - x0) / 2), rowHeight / 2);

          const activeYTarget =
            activeChildIndex !== -1 ? activeChildIndex * rowHeight + rowHeight / 2 : 0;
          const activePathD =
            activeChildIndex !== -1
              ? `M ${x0} 0 L ${x0} ${Math.max(0, activeYTarget - r)} Q ${x0} ${activeYTarget} ${x0 + r} ${activeYTarget} L ${xEnd} ${activeYTarget}`
              : "";

          return (
            <div key={group.label || groupIndex} style={{ position: "relative" }}>
              {/* Active section indicator bar on the outer rail */}
              {hasActiveChild ? (
                <motion.div
                  layoutId="branched-menu-rail-indicator"
                  transition={{ duration: drawSeconds * 0.75, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    position: "absolute",
                    left: -railOffset + 1.5,
                    top: 6,
                    width: lineWidth + 1,
                    height: rowHeight - 12,
                    borderRadius: 999,
                    backgroundColor: accentColor,
                  }}
                />
              ) : null}

              <button
                type="button"
                onClick={() => toggleGroup(groupIndex)}
                aria-expanded={isOpen}
                style={{
                  width: "100%",
                  height: rowHeight,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0 10px",
                  border: "none",
                  borderRadius: 10,
                  background: "transparent",
                  color: hasActiveChild ? accentColor : color,
                  fontFamily: "inherit",
                  fontSize,
                  fontWeight: 650,
                  letterSpacing: "-0.01em",
                  cursor: "pointer",
                  transition: "background-color 150ms ease, color 150ms ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = hoverBg;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "transparent";
                }}
              >
                <span
                  style={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {group.label}
                </span>

                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: foldSeconds, ease: [0.22, 1, 0.36, 1] }}
                  style={{ display: "inline-flex", alignItems: "center", color: mutedColor }}
                >
                  <HugeiconsIcon icon={ArrowDown01Icon} size={15} strokeWidth={2} />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && children.length > 0 ? (
                  <motion.div
                    key="branch-list"
                    initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: foldSeconds, ease: [0.22, 1, 0.36, 1] }}
                    style={{ overflow: "hidden", position: "relative" }}
                  >
                    {/* SVG Trunk and Curved Branch Connectors */}
                    <svg
                      width={indent}
                      height={svgHeight}
                      viewBox={`0 0 ${indent} ${svgHeight}`}
                      fill="none"
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        pointerEvents: "none",
                      }}
                    >
                      {/* Base dimmed trunk & branch paths */}
                      {children.map((child, childIndex) => {
                        const yTarget = childIndex * rowHeight + rowHeight / 2;
                        const yCurveStart = Math.max(0, yTarget - r);
                        const d = `M ${x0} ${childIndex === 0 ? 0 : Math.max(0, (childIndex - 1) * rowHeight + rowHeight / 2 - r)} L ${x0} ${yCurveStart} Q ${x0} ${yTarget} ${x0 + r} ${yTarget} L ${xEnd} ${yTarget}`;

                        return (
                          <path
                            key={`base-${child.value || childIndex}`}
                            d={d}
                            stroke={lineColor}
                            strokeWidth={lineWidth}
                            strokeLinecap="round"
                            fill="none"
                          />
                        );
                      })}

                      {/* Animated bright active path from top of trunk to the active item */}
                      {hasActiveChild && activePathD ? (
                        <motion.path
                          key={`active-${groupIndex}-${currentActive}`}
                          d={activePathD}
                          stroke={accentColor}
                          strokeWidth={lineWidth + 0.4}
                          strokeLinecap="round"
                          fill="none"
                          initial={prefersReducedMotion ? false : { pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{
                            duration: drawSeconds,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        />
                      ) : null}
                    </svg>

                    {/* Child Items */}
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      {children.map((child, childIndex) => {
                        const isActive = child.value === currentActive;

                        return (
                          <button
                            key={child.value || childIndex}
                            type="button"
                            onClick={() => handleSelect(child)}
                            style={{
                              width: `calc(100% - ${indent - 4}px)`,
                              marginLeft: indent - 4,
                              height: rowHeight,
                              display: "flex",
                              alignItems: "center",
                              gap: 9,
                              padding: "0 10px",
                              border: "none",
                              borderRadius: 10,
                              backgroundColor: isActive ? activeBg : "transparent",
                              color: isActive ? accentColor : mutedColor,
                              fontFamily: "inherit",
                              fontSize: fontSize - 0.5,
                              fontWeight: isActive ? 650 : 500,
                              letterSpacing: "-0.01em",
                              cursor: "pointer",
                              textAlign: "left",
                              transition: "background-color 140ms ease, color 140ms ease",
                            }}
                            onMouseEnter={(e) => {
                              if (!isActive) {
                                e.currentTarget.style.backgroundColor = hoverBg;
                                e.currentTarget.style.color = color;
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isActive) {
                                e.currentTarget.style.backgroundColor = "transparent";
                                e.currentTarget.style.color = mutedColor;
                              }
                            }}
                          >
                            {child.icon ? (
                              <HugeiconsIcon
                                icon={child.icon}
                                size={16}
                                color={isActive ? accentColor : "currentColor"}
                                strokeWidth={isActive ? 2 : 1.75}
                              />
                            ) : null}
                            <span
                              style={{
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {child.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </nav>
  );
};

export default BranchedMenu;
