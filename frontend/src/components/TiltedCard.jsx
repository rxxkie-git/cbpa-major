import { useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import "./TiltedCard.css";

const DEFAULT_SPRING = {
  damping: 30,
  stiffness: 140,
  mass: 1.4,
};

export function TiltedCardLayer({
  depth = 20,
  children,
  className = "",
  style = {},
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className={`tilted-card-layer ${className}`.trim()}
      style={{
        transform: prefersReducedMotion ? "none" : `translateZ(${depth}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export default function TiltedCard({
  imageSrc,
  altText = "Tilted card",
  captionText = "",
  containerHeight = "auto",
  containerWidth = "100%",
  imageHeight = "100%",
  imageWidth = "100%",
  scaleOnHover = 1.03,
  rotateAmplitude = 10,
  showTooltip = true,
  overlayContent = null,
  displayOverlayContent = false,
  glare = 0.35,
  shadow = 0.4,
  backContent = null,
  borderRadius = "24px",
  onClick,
  className = "",
  style = {},
  children,
}) {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(0, DEFAULT_SPRING);
  const rotateY = useSpring(0, DEFAULT_SPRING);
  const scale = useSpring(1, DEFAULT_SPRING);
  const opacity = useSpring(0);
  const rotateFigcaption = useSpring(0, {
    stiffness: 350,
    damping: 30,
    mass: 1,
  });

  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacity = useSpring(0, { stiffness: 200, damping: 28 });

  const [lastY, setLastY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);

  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, ${
    Math.max(0, Math.min(1, glare)) * 0.45
  }), transparent 62%)`;

  const handleMouseMove = (e) => {
    if (!ref.current || prefersReducedMotion) return;

    const rect = ref.current.getBoundingClientRect();
    const offsetX = e.clientX - rect.left - rect.width / 2;
    const offsetY = e.clientY - rect.top - rect.height / 2;

    const rotationX = (offsetY / (rect.height / 2)) * -rotateAmplitude;
    const rotationY = (offsetX / (rect.width / 2)) * rotateAmplitude;

    rotateX.set(rotationX);
    rotateY.set(rotationY);

    x.set(e.clientX - rect.left);
    y.set(e.clientY - rect.top);

    const pctX = ((e.clientX - rect.left) / rect.width) * 100;
    const pctY = ((e.clientY - rect.top) / rect.height) * 100;
    glareX.set(pctX);
    glareY.set(pctY);

    const velocityY = offsetY - lastY;
    rotateFigcaption.set(-velocityY * 0.6);
    setLastY(offsetY);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (prefersReducedMotion) return;
    scale.set(scaleOnHover);
    opacity.set(1);
    if (glare > 0) {
      glareOpacity.set(1);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    opacity.set(0);
    glareOpacity.set(0);
    scale.set(1);
    rotateX.set(0);
    rotateY.set(0);
    rotateFigcaption.set(0);
  };

  const handleClick = (e) => {
    onClick?.(e);
    if (!backContent) return;
    setIsFlipped((prev) => !prev);
  };

  const shadowValue =
    shadow > 0
      ? isHovered
        ? `0 28px 56px -14px rgba(0, 0, 0, ${0.28 + shadow * 0.36})`
        : `0 14px 32px -10px rgba(0, 0, 0, ${0.14 + shadow * 0.2})`
      : "none";

  return (
    <figure
      ref={ref}
      className={`tilted-card-figure ${className}`.trim()}
      style={{
        height: containerHeight,
        width: containerWidth,
        cursor: backContent || onClick ? "pointer" : "default",
        ...style,
      }}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
    >
      <motion.div
        className="tilted-card-inner"
        style={{
          width: imageSrc ? imageWidth : "100%",
          height: imageSrc ? imageHeight : "100%",
          rotateX: prefersReducedMotion ? 0 : rotateX,
          rotateY: prefersReducedMotion ? 0 : rotateY,
          scale: prefersReducedMotion ? 1 : scale,
          borderRadius,
        }}
      >
        <motion.div
          className="tilted-card-flipper"
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 180, damping: 24 }
          }
          style={{ borderRadius }}
        >
          {/* Front Face */}
          <div
            className="tilted-card-face"
            style={{
              borderRadius,
              boxShadow: shadowValue,
              transition: "box-shadow 260ms ease",
            }}
          >
            {imageSrc && (
              <img
                src={imageSrc}
                alt={altText}
                className="tilted-card-img"
                style={{
                  width: imageWidth,
                  height: imageHeight,
                  borderRadius,
                }}
              />
            )}

            {children}

            {displayOverlayContent && overlayContent && (
              <div className="tilted-card-overlay">{overlayContent}</div>
            )}

            {glare > 0 && !prefersReducedMotion && (
              <motion.div
                className="tilted-card-glare"
                style={{
                  background: glareBackground,
                  opacity: glareOpacity,
                  borderRadius,
                }}
              />
            )}
          </div>

          {/* Back Face (optional) */}
          {backContent && (
            <div
              className="tilted-card-face-back"
              style={{
                borderRadius,
                boxShadow: shadowValue,
                transition: "box-shadow 260ms ease",
              }}
            >
              {backContent}
            </div>
          )}
        </motion.div>
      </motion.div>

      {showTooltip && captionText && (
        <motion.figcaption
          className="tilted-card-caption"
          style={{
            x,
            y,
            opacity,
            rotate: rotateFigcaption,
          }}
        >
          {captionText}
        </motion.figcaption>
      )}
    </figure>
  );
}
