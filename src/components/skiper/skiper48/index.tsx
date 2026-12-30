"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { A11y, Autoplay, EffectCards, Keyboard, Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css/effect-cards";
import "swiper/css/pagination";
import "swiper/css/navigation";
import "swiper/css";

import "./carousel.css";

type CarouselImage = { src: string; alt: string; caption?: string };

const Skiper48 = ({ images }: { images: CarouselImage[] }) => (
  <Carousel_002 images={images} loop />
);

export { Skiper48 };

const Carousel_002 = ({
  images,
  className,
  showPagination = false,
  showNavigation = false,
  loop = true,
  autoplay = false,
  spaceBetween = 40,
}: {
  images: CarouselImage[];
  className?: string;
  showPagination?: boolean;
  showNavigation?: boolean;
  loop?: boolean;
  autoplay?: boolean;
  spaceBetween?: number;
}) => {
  const reducedMotion = useReducedMotion();
  // The cards effect needs four buffer slides on each side to reorder a loop.
  const canLoop = loop && images.length >= (reducedMotion ? 2 : 9);
  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, translateY: 20 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{
        duration: reducedMotion ? 0 : 0.3,
        delay: reducedMotion ? 0 : 0.5,
      }}
      className={["skiper-card-carousel", className].filter(Boolean).join(" ")}
    >
      <Swiper
        spaceBetween={spaceBetween}
        autoplay={
          autoplay && !reducedMotion
            ? {
                delay: 1000,
                disableOnInteraction: false,
              }
            : false
        }
        key={reducedMotion ? "reduced" : "cards"}
        effect={reducedMotion ? "slide" : "cards"}
        speed={reducedMotion ? 0 : 300}
        keyboard={{ enabled: true, onlyInViewport: true }}
        a11y={{ enabled: true }}
        grabCursor={true}
        loop={canLoop}
        rewind={loop && !canLoop}
        pagination={
          showPagination
            ? {
                clickable: true,
              }
            : false
        }
        navigation={
          showNavigation
            ? {
                nextEl: ".swiper-button-next",
                prevEl: ".swiper-button-prev",
                addIcons: false,
              }
            : false
        }
        className="Carousal_002"
        modules={[EffectCards, Autoplay, Pagination, Navigation, A11y, Keyboard]}
      >
        {images.map((image) => (
          <SwiperSlide key={image.src}>
            <img
              width={670}
              height={332}
              decoding="async"
              draggable={false}
              src={image.src}
              alt={image.alt}
            />
            {image.caption && <p className="skiper-card-caption">{image.caption}</p>}
          </SwiperSlide>
        ))}
        {showNavigation && (
          <div>
            <button type="button" className="swiper-button-next" aria-label="Next stage revision">
              <ChevronRightIcon aria-hidden="true" />
            </button>
            <button type="button" className="swiper-button-prev" aria-label="Previous stage revision">
              <ChevronLeftIcon aria-hidden="true" />
            </button>
          </div>
        )}
      </Swiper>
    </motion.div>
  );
};

export { Carousel_002 };

/**
 * Skiper 48 Carousel_002 — React + Swiper
 * Built with Swiper.js - Read docs to learn more https://swiperjs.com/
 * Illustrations by AarzooAly - https://x.com/AarzooAly
 *
 * License & Usage:
 * - Free to use and modify in both personal and commercial projects.
 * - Attribution to Skiper UI is required when using the free version.
 * - No attribution required with Skiper UI Pro.
 *
 * Feedback and contributions are welcome.
 *
 * Author: @gurvinder-singh02
 * Website: https://gxuri.me
 * Twitter: https://x.com/Gur__vi
 */
