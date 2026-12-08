"use client";

import React, { useState, useMemo, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Heart,
  Glasses,
  ShieldCheck,
  Truck,
  RotateCcw,
  Star,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  MessageCircle,
  Share2,
} from "lucide-react";
import { Product, ProductVariant, SelectedLensConfig } from "@/types";
import { useWishlist } from "@/context/WishlistContext";
import { useCart } from "@/context/CartContext";
import { formatCurrency, isLightColor } from "@/lib/utils";
import { toast } from "sonner";
import { ProductCard } from "@/components/home/ProductCard";
import { LensCustomizerModal } from "@/components/optical/LensCustomizerModal";
import { PincodeEstimator } from "@/components/product/PincodeEstimator";
import { getProductFallbackImage } from "@/lib/productsService";

interface ProductDetailViewProps {
  product: Product;
  allProducts?: Product[];
}

function WhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.885-9.884 9.885m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  allProducts = [],
}) => {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { addItem, addCustomLensToCart, openCart } = useCart();

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [copiedCoupon, setCopiedCoupon] = useState(false);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  // Reset indices when product changes
  useEffect(() => {
    setActiveImgIdx(0);
    setSelectedVariantIdx(0);
  }, [product.id, product.name]);

  // Reset image view to first angle whenever colorway variant changes
  useEffect(() => {
    setActiveImgIdx(0);
  }, [selectedVariantIdx]);

  // Accordions state
  const [openAccordions, setOpenAccordions] = useState<{ [key: string]: boolean }>({
    about: false,
    pledge: false,
    shipping: false,
  });

  const toggleAccordion = useCallback((key: string) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const saved = isInWishlist(product.id);

  const selectedVariant =
    product.variants && product.variants.length > 0
      ? product.variants[selectedVariantIdx]
      : undefined;

  const isContactLensProduct =
    (product.category || "").toLowerCase() === "contact-lenses" ||
    (product.slug || product.id || "").toLowerCase().startsWith("so-cl-");

  const isValidImageUrl = (url?: string): boolean => {
    if (!url || typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!trimmed.startsWith("/") && !trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
      return false;
    }
    const lower = trimmed.toLowerCase();
    if (
      lower.includes("banner") ||
      lower.includes("promo") ||
      lower.includes("crop_") ||
      lower.includes("inspect_")
    ) {
      return false;
    }
    if (
      !isContactLensProduct &&
      (lower.includes("precision1") ||
        lower.includes("alcon") ||
        lower.includes("contact_lens") ||
        lower.includes("contact-lens") ||
        lower.includes("baush") ||
        lower.includes("bausch") ||
        lower.includes("optima38") ||
        lower.includes("optima") ||
        lower.includes("biotrue") ||
        lower.includes("purevision") ||
        lower.includes("acuvue") ||
        lower.includes("coopervision") ||
        lower.includes("freshlook") ||
        lower.includes("soflens") ||
        lower.includes("airoptix") ||
        lower.includes("air_optix") ||
        lower.includes("dailies"))
    ) {
      return false;
    }
    return true;
  };

  const thumbnailContainerRef = useRef<HTMLDivElement>(null);

  // Dynamic Image Array based on Selected Variant
  const imagesToDisplay = useMemo(() => {
    const list: string[] = [];

    const addImg = (url?: string) => {
      if (!url || !isValidImageUrl(url)) return;
      const clean = url.trim();
      if (!list.includes(clean)) {
        list.push(clean);
      }
    };

    // 1. Check active color variant
    const activeColorVariant = product.colorVariants?.[selectedVariantIdx];
    const activeVariant = product.variants?.[selectedVariantIdx];
    const featuredImg = activeVariant?.image || activeColorVariant?.featuredImage;

    // 2. Add primary featured image first
    if (featuredImg) {
      addImg(featuredImg);
    }

    // 3. Add dedicated gallery images for this variant from activeVariant.images
    if (activeVariant?.images && Array.isArray(activeVariant.images)) {
      activeVariant.images.forEach(addImg);
    }

    // 4. Add dedicated gallery images for this variant from activeColorVariant.gallery
    if (activeColorVariant?.gallery && Array.isArray(activeColorVariant.gallery)) {
      activeColorVariant.gallery.forEach(addImg);
    }

    const hasMultipleVariants = Boolean(
      (product.variants && product.variants.length > 1) ||
      (product.colorVariants && product.colorVariants.length > 1)
    );

    // 5. If this is a multi-variant product and we already have dedicated images,
    // never cross-pollinate this variant's gallery with other variants' images.
    if (!hasMultipleVariants || list.length === 0) {
      if (product.images && product.images.length > 0) {
        // Barcode matching across product images (only if list is empty)
        if (featuredImg && list.length === 0) {
          const cleanFeatured = featuredImg.split("?")[0];
          const filename = cleanFeatured.split("/").pop() || "";
          const barcodeMatch = filename.match(/(\d{8,14})/);
          const barcode = barcodeMatch ? barcodeMatch[1] : null;

          if (barcode) {
            product.images.forEach((img) => {
              if (isValidImageUrl(img) && img.split("?")[0].includes(barcode)) {
                addImg(img);
              }
            });
          }
        }

        // Color code tokens matching (e.g. 2012, 8208, KB7, M4P) only if list is empty
        const colorTokens = [
          ...(activeVariant?.colorName || "").split(/[\s/_-]+/),
          activeColorVariant?.sku?.split("-").pop(),
        ].filter((tok): tok is string => Boolean(tok && tok.length >= 2 && !/^(black|brown|gold|grey|gray|blue|green|unisex|men|women)$/i.test(tok)));

        if (colorTokens.length > 0 && list.length === 0) {
          product.images.forEach((img) => {
            if (isValidImageUrl(img)) {
              const lowerImg = img.toLowerCase();
              if (colorTokens.some((t) => lowerImg.includes(t.toLowerCase()))) {
                addImg(img);
              }
            }
          });
        }

        // Include general product images only if list is empty or if single variant
        if (list.length === 0 || (!hasMultipleVariants && list.length <= 1)) {
          product.images.forEach(addImg);
        }
      }
    }

    // 7. Fallback safety
    if (list.length === 0) {
      if (product.images && product.images.length > 0) {
        product.images.forEach(addImg);
      } else if (product.img) {
        addImg(product.img);
      }
    }

    if (list.length === 0) {
      list.push(getProductFallbackImage(product.shape, product.slug));
    }

    return list;
  }, [product, selectedVariantIdx]);

  const currentImage = imagesToDisplay[activeImgIdx] || imagesToDisplay[0];

  // Auto-scroll active thumbnail into view
  useEffect(() => {
    if (thumbnailContainerRef.current) {
      const activeEl = thumbnailContainerRef.current.children[activeImgIdx] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
          inline: "nearest",
        });
      }
    }
  }, [activeImgIdx]);

  const getHdImageUrl = useCallback((url?: string): string => {
    if (!url || typeof url !== "string") return getProductFallbackImage(product.shape, product.slug);
    let clean = url.trim();
    if (clean.includes("cdn.shopify.com")) {
      clean = clean.replace(/_([0-9]+x[0-9]*|_compact|_medium|_grande|_large)/g, "");
      const sep = clean.includes("?") ? "&" : "?";
      return `${clean}${sep}width=2048&quality=95`;
    }
    return clean;
  }, [product.shape, product.slug]);

  // Proactively preload all variants and catalog images on mount for zero-latency switching
  useEffect(() => {
    if (typeof window === "undefined") return;
    const allUrls: string[] = [];
    if (product.images) allUrls.push(...product.images);
    if (product.img) allUrls.push(product.img);
    if (product.variants) {
      product.variants.forEach((v) => {
        if (v.image) allUrls.push(v.image);
        if (v.images) allUrls.push(...v.images);
      });
    }
    if (product.colorVariants) {
      product.colorVariants.forEach((cv) => {
        if (cv.featuredImage) allUrls.push(cv.featuredImage);
        if (cv.gallery) allUrls.push(...cv.gallery);
      });
    }

    const unique = Array.from(
      new Set(allUrls.filter((u): u is string => Boolean(u && isValidImageUrl(u))))
    );
    unique.forEach((u) => {
      const img = new window.Image();
      img.src = getHdImageUrl(u);
    });
  }, [product, getHdImageUrl]);

  const handlePrevImage = useCallback(() => {
    setActiveImgIdx((prev) => (prev > 0 ? prev - 1 : imagesToDisplay.length - 1));
  }, [imagesToDisplay.length]);

  const handleNextImage = useCallback(() => {
    setActiveImgIdx((prev) => (prev < imagesToDisplay.length - 1 ? prev + 1 : 0));
  }, [imagesToDisplay.length]);

  const handleAddToCart = () => {
    addItem(product, selectedVariant?.colorHex || product.colors?.[0] || "#1A1816");
    toast.success(`Added ${product.brand} - ${product.name} to your shopping bag.`);
    openCart();
  };

  const handleConfirmLensConfig = (config: SelectedLensConfig) => {
    addCustomLensToCart(product, config);
    setIsCustomizerOpen(false);
    toast.success(`Added custom prescription lenses for ${product.name} to cart.`);
    openCart();
  };

  const handleCopyCoupon = () => {
    navigator.clipboard.writeText("FLAT12");
    setCopiedCoupon(true);
    toast.success("Coupon FLAT12 copied to clipboard! 12% off applied at checkout.");
    setTimeout(() => setCopiedCoupon(false), 2500);
  };

  const handleWhatsAppChat = () => {
    const text = encodeURIComponent(
      `Hi Shivam Optical, I am inquiring about ${product.brand} - ${product.name} (Price: ${formatCurrency(product.price)}). Could you provide live photos and concierge styling guidance?`
    );
    window.open(`https://wa.me/919779990207?text=${text}`, "_blank");
  };

  const handlePrescriptionWhatsApp = () => {
    const brandName = product.brand?.trim() || "Eyewear";
    const productName = product.name?.replace(/\s+/g, " ").trim();
    const activeVariant = product.variants?.[selectedVariantIdx];
    const colorName =
      activeVariant?.colorName?.replace(/\s+/g, " ").trim() ||
      product.color ||
      "Standard";
    const framePrice = formatCurrency(product.price);
    const productUrl =
      typeof window !== "undefined"
        ? window.location.href
        : `https://www.shivamoptical.in/product/${product.id}`;

    const message = [
      `*Prescription Lens Order & Optician Consultation*`,
      ``,
      `Hello Shivam Optical, I would like to order prescription lenses for this frame:`,
      `• *Frame:* ${brandName} - ${productName}`,
      `• *Selected Color:* ${colorName}`,
      `• *Frame Price:* ${framePrice}`,
      `• *Product Link:* ${productUrl}`,
      ``,
      `I am sharing my eye prescription details / doctor Rx photo here. Please guide me on suitable lenses (Nikon / Zeiss / Essilor / Blue-cut) and customized laboratory fitting.`,
    ].join("\n");

    const encoded = encodeURIComponent(message);
    toast.success("Connecting with Shivam Optical master optician on WhatsApp...");
    window.open(`https://wa.me/919779990207?text=${encoded}`, "_blank", "noopener,noreferrer");
  };

  const formattedMaterial = product.material
    ? product.material
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    : "Acetate";

  const formattedShape = product.shape
    ? product.shape.charAt(0).toUpperCase() + product.shape.slice(1)
    : "Rectangle";

  const formattedRimType = useMemo(() => {
    if (product.category === "contact-lenses") return null;
    const r = (product.rimType || "").toLowerCase().replace(/[\s_]+/g, "-");
    if (r.includes("half") || r.includes("semi")) return "Half Rim";
    if (r.includes("less") || r.includes("no-rim")) return "Rimless";
    return "Full Rim";
  }, [product.rimType, product.category]);

  const countryOfOrigin =
    product.brand.toLowerCase() === "cartier" || product.brand.toLowerCase() === "lindberg"
      ? "Japan / France"
      : product.brand.toLowerCase() === "maybach"
      ? "Germany"
      : "Italy";

  const relatedProducts = useMemo(() => {
    if (allProducts && allProducts.length > 0) {
      return allProducts.filter((p) => p.id !== product.id).slice(0, 4);
    }
    return [];
  }, [allProducts, product.id]);

  return (
    <div className="bg-[#FAF7F2] min-h-screen text-[#1A1816] font-sans antialiased selection:bg-[#C5A059] selection:text-white pb-20 lg:pb-0">
      {/* 1. Breadcrumb Trail */}
      <nav
        aria-label="Breadcrumb"
        className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-5 pb-3"
      >
        <ol className="flex items-center space-x-2 text-[11px] text-[#716B64] font-sans">
          <li>
            <Link href="/" className="hover:text-[#1A1816] transition-colors cursor-pointer">
              Home
            </Link>
          </li>
          <li className="text-neutral-300">/</li>
          <li>
            <Link
              href={`/products?brand=${encodeURIComponent(product.brand)}`}
              className="uppercase tracking-wider hover:text-[#1A1816] transition-colors cursor-pointer"
            >
              {product.brand}
            </Link>
          </li>
          <li className="text-neutral-300">/</li>
          <li
            className="font-medium text-[#1A1816] truncate max-w-[220px] sm:max-w-md"
            aria-current="page"
          >
            {product.name}
          </li>
        </ol>
      </nav>

      {/* 2. Main Product Showcase Stage */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Gallery & Accordions (Span 7) */}
          <div className="lg:col-span-7 flex flex-col space-y-4">
            {/* Gallery Showcase: Vertical Thumbnails on Left + Fitted Main Hero Image on Right */}
            <div className="flex flex-col-reverse sm:flex-row gap-3 lg:gap-4 items-start w-full">
              {/* Left Column: Thumbnails (Horizontal on Mobile, Vertical Rail on sm+) */}
              {imagesToDisplay.length > 1 && (
                <div
                  ref={thumbnailContainerRef}
                  className="w-full sm:w-20 shrink-0 flex flex-row sm:flex-col gap-2 overflow-x-auto sm:overflow-y-auto max-h-[440px] lg:max-h-[480px] scrollbar-none py-1 sm:py-0 select-none snap-x snap-mandatory"
                >
                  {imagesToDisplay.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImgIdx(idx)}
                      className={`relative w-14 h-14 sm:w-20 sm:h-20 shrink-0 snap-start rounded-xl bg-white border p-1 transition-all cursor-pointer flex items-center justify-center overflow-hidden ${
                        activeImgIdx === idx
                          ? "border-[#C5A059] ring-2 ring-[#C5A059]/40 shadow-xs"
                          : "border-[#E8DEC8] hover:border-neutral-400 opacity-80 hover:opacity-100"
                      }`}
                      aria-label={`View angle ${idx + 1}`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.name} view ${idx + 1}`}
                        className="w-full h-full object-contain"
                        loading="lazy"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = getProductFallbackImage(product.shape, product.slug);
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Right Column: Main Hero Eyewear Image Stage */}
              <div className="bg-white rounded-2xl border border-[#E8DEC8] flex-1 w-full h-[380px] sm:h-[440px] lg:h-[480px] relative flex items-center justify-center p-4 sm:p-6 shadow-xs group overflow-hidden select-none isolate">
                {/* Floating Wishlist Heart Button */}

                {/* Floating Wishlist Heart Button */}
                <button
                  onClick={() => toggleWishlist(product.id)}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#E8DEC8] text-[#1A1816] flex items-center justify-center shadow-xs transition-all duration-200 cursor-pointer hover:scale-105 z-20"
                  aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
                >
                  <Heart
                    className={`w-4 h-4 transition-colors ${
                      saved ? "fill-red-500 text-red-500" : "text-neutral-400 hover:text-red-500"
                    }`}
                  />
                </button>

                {/* Left Carousel Arrow */}
                {imagesToDisplay.length > 1 && (
                  <button
                    onClick={handlePrevImage}
                    className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#E8DEC8] text-[#1A1816] flex items-center justify-center shadow-xs transition-all duration-200 cursor-pointer hover:scale-105 opacity-80 group-hover:opacity-100 z-10"
                    aria-label="Previous view angle"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}

                {/* Main Eyewear Image - Pristine Ultra-HD Quality & Cleanly Fitted with zero latency */}
                <div className="w-full h-full flex items-center justify-center p-2 sm:p-4">
                  <img
                    key={`${product.id}-${selectedVariantIdx}-${activeImgIdx}`}
                    src={getHdImageUrl(currentImage)}
                    alt={`${product.brand} - ${product.name}`}
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      if (product.images && product.images[0] && !target.src.includes(product.images[0])) {
                        target.src = product.images[0];
                      } else if (product.img && !target.src.includes(product.img)) {
                        target.src = product.img;
                      } else {
                        target.src = getProductFallbackImage(product.shape, product.slug);
                      }
                    }}
                    className="w-full h-full max-h-[340px] sm:max-h-[400px] object-contain filter drop-shadow-md transition-opacity duration-200 animate-in fade-in fill-mode-forwards select-none"
                    loading="eager"
                    style={{ imageRendering: "-webkit-optimize-contrast" }}
                  />
                </div>

                {/* Right Carousel Arrow */}
                {imagesToDisplay.length > 1 && (
                  <button
                    onClick={handleNextImage}
                    className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#E8DEC8] text-[#1A1816] flex items-center justify-center shadow-xs transition-all duration-200 cursor-pointer hover:scale-105 opacity-80 group-hover:opacity-100 z-10"
                    aria-label="Next view angle"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}

                {/* View Angle Counter Indicator */}
                {imagesToDisplay.length > 1 && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 px-2.5 py-1 rounded-full bg-white/85 backdrop-blur-xs border border-[#E8DEC8] text-[10px] text-[#716B64] font-medium flex items-center gap-1.5 shadow-2xs">
                    <span>Angle {activeImgIdx + 1} of {imagesToDisplay.length}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Information Accordions */}
            <div className="border-t border-[#E8DEC8] divide-y divide-[#E8DEC8] pt-2">
              {/* Accordion 1: About Us */}
              <div className="py-4">
                <button
                  onClick={() => toggleAccordion("about")}
                  className="w-full flex items-center justify-between text-left text-xs sm:text-sm font-bold uppercase tracking-[0.15em] text-[#1A1816] hover:text-[#C5A059] transition-colors cursor-pointer"
                >
                  <span>ABOUT SHIVAM OPTICAL</span>
                  {openAccordions.about ? (
                    <Minus className="w-4 h-4 text-neutral-500" />
                  ) : (
                    <Plus className="w-4 h-4 text-neutral-500" />
                  )}
                </button>
                {openAccordions.about && (
                  <div className="pt-3.5 pb-1 text-xs sm:text-sm leading-relaxed text-neutral-600 font-normal animate-in fade-in duration-200">
                    Shivam Optical is India&apos;s premier optical store and clinical vision center.
                    For over decades, we have curated the world&apos;s most prestigious eyewear houses,
                    delivering master craftsmanship, digital wavefront prescription lenses, and bespoke optical
                    solutions engineered with certified European laboratory precision.
                  </div>
                )}
              </div>

              {/* Accordion 2: The Shivam Pledge */}
              <div className="py-4">
                <button
                  onClick={() => toggleAccordion("pledge")}
                  className="w-full flex items-center justify-between text-left text-xs sm:text-sm font-bold uppercase tracking-[0.15em] text-[#1A1816] hover:text-[#C5A059] transition-colors cursor-pointer"
                >
                  <span>THE SHIVAM PLEDGE | AUTHENTICITY &amp; WARRANTY</span>
                  {openAccordions.pledge ? (
                    <Minus className="w-4 h-4 text-neutral-500" />
                  ) : (
                    <Plus className="w-4 h-4 text-neutral-500" />
                  )}
                </button>
                {openAccordions.pledge && (
                  <div className="pt-3.5 pb-1 text-xs sm:text-sm leading-relaxed text-neutral-600 font-normal animate-in fade-in duration-200">
                    Every spectacle frame and sunglass sold at Shivam Optical is 100% authentic, sourced
                    directly from certified brand distributors with original certificate of authenticity,
                    branded protective hard case, microfiber cleaning cloth, and a 1-year manufacturer warranty
                    covering manufacturing defects.
                  </div>
                )}
              </div>

              {/* Accordion 3: Shipping & Returns */}
              <div className="py-4 border-b border-[#E8DEC8]">
                <button
                  onClick={() => toggleAccordion("shipping")}
                  className="w-full flex items-center justify-between text-left text-xs sm:text-sm font-bold uppercase tracking-[0.15em] text-[#1A1816] hover:text-[#C5A059] transition-colors cursor-pointer"
                >
                  <span>SHIPPING &amp; RETURNS</span>
                  {openAccordions.shipping ? (
                    <Minus className="w-4 h-4 text-neutral-500" />
                  ) : (
                    <Plus className="w-4 h-4 text-neutral-500" />
                  )}
                </button>
                {openAccordions.shipping && (
                  <div className="pt-3.5 pb-1 text-xs sm:text-sm leading-relaxed text-neutral-600 font-normal animate-in fade-in duration-200">
                    Complimentary express insured courier delivery across India via BlueDart within 48 to 72 hours.
                    We offer a hassle-free 7-day exchange policy for unused frames with original packaging intact.
                    Prescription lenses are custom-manufactured to diopter specifications and backed by our
                    Vision Clarity Guarantee.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Buying Actions & Specifications (Span 5) */}
          <div className="lg:col-span-5 flex flex-col space-y-3.5 sm:space-y-4">
            {/* Brand & Title */}
            <div>
              <span className="font-sans text-[12px] sm:text-[13px] font-normal uppercase tracking-[0.2em] text-[#1A1816] block mb-1">
                {product.brand}
              </span>
              <h1 className="font-sans text-[24px] sm:text-[28px] font-normal uppercase tracking-[0.03em] text-[#1A1816] leading-[1.25]">
                {product.name.replace(/\s+/g, " ").trim()}
              </h1>
            </div>

            {/* Price */}
            <div className="font-sans text-[17px] font-normal text-[#1A1816] flex items-center gap-3">
              <span className="font-bold text-xl text-[#0A251C]">
                {formatCurrency(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-sm text-neutral-400 line-through font-normal">
                  {formatCurrency(product.originalPrice)}
                </span>
              )}
              {(() => {
                const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
                const discount = hasDiscount
                  ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
                  : (product.discountPct && product.discountPct > 0 ? product.discountPct : 0);
                return discount > 0 ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#512D2B] text-white text-[10px] font-bold tracking-wider uppercase">
                    SAVE {discount}%
                  </span>
                ) : null;
              })()}
            </div>

            {/* Colorway Variant Selection */}
            {(() => {
              const rawVariants =
                product.variants && product.variants.length > 0
                  ? product.variants
                  : (product.colorVariants || []).map((cv, i) => ({
                      id: cv.id || `cv-${i}`,
                      colorName: cv.colorName,
                      colorHex: cv.colorHex,
                      image: cv.featuredImage,
                      images: cv.gallery,
                    }));

              if (rawVariants.length === 0) return null;

              // Deduplicate swatches so each swatch strictly represents a distinct colorway
              const seen = new Set<string>();
              const uniqueColorways: { variant: (typeof rawVariants)[0]; originalIdx: number }[] = [];

              rawVariants.forEach((v, idx) => {
                const cleanName = (v.colorName || "")
                  .replace(/\s*\((?:size\s*)?[0-9]+\s*(?:mm)?\)/gi, "")
                  .replace(/\s+/g, " ")
                  .trim()
                  .toLowerCase();
                const isPlaceholder = !cleanName || cleanName === "atelier signature noir";
                const key = isPlaceholder
                  ? `${v.colorHex || ""}-${v.image || idx}`
                  : cleanName;

                if (!seen.has(key)) {
                  seen.add(key);
                  uniqueColorways.push({ variant: v, originalIdx: idx });
                }
              });

              const activeVariant = rawVariants[selectedVariantIdx];
              const activeColorName =
                activeVariant?.colorName?.replace(/\s+/g, " ").trim() ||
                product.color;

              return (
                <div className="space-y-2 pt-0.5">
                  <span className="font-sans text-[11px] font-medium text-[#1A1816] uppercase tracking-wider block">
                    Color:{" "}
                    <span className="font-semibold text-[#0A251C]">
                      {activeColorName}
                    </span>
                  </span>
                  {uniqueColorways.length > 1 && (
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {uniqueColorways.map(({ variant: v, originalIdx }) => {
                        const isSelected =
                          selectedVariantIdx === originalIdx ||
                          (activeVariant &&
                            (activeVariant.colorName || "")
                              .replace(/\s*\((?:size\s*)?[0-9]+\s*(?:mm)?\)/gi, "")
                              .trim()
                              .toLowerCase() ===
                              (v.colorName || "")
                                .replace(/\s*\((?:size\s*)?[0-9]+\s*(?:mm)?\)/gi, "")
                                .trim()
                                .toLowerCase());

                        const isLight = isLightColor(v.colorHex);

                        return (
                          <button
                            key={v.id || originalIdx}
                            type="button"
                            onClick={() => {
                              setSelectedVariantIdx(originalIdx);
                              setActiveImgIdx(0);
                            }}
                            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 transition-all cursor-pointer flex items-center justify-center relative ${
                              isSelected
                                ? "border-[#C5A059] ring-2 ring-[#C5A059]/40 scale-110 shadow-xs"
                                : "border-neutral-300/80 opacity-85 hover:opacity-100 hover:scale-105"
                            }`}
                            style={{ backgroundColor: v.colorHex || "#1A1816" }}
                            title={v.colorName?.replace(/\s+/g, " ").trim()}
                            aria-label={`Select color ${v.colorName}`}
                          >
                            {isSelected && (
                              <Check
                                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5] ${
                                  isLight ? "text-[#1A1816]" : "text-white drop-shadow-xs"
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Primary Action: ADD TO CART */}
            <button
              onClick={handleAddToCart}
              className="w-full bg-[#0A251C] hover:bg-[#C5A059] text-white py-3.5 px-6 font-sans font-medium text-[12px] sm:text-[13px] uppercase tracking-[0.16em] transition-all duration-200 cursor-pointer shadow-sm active:scale-[0.99] text-center rounded-xl"
            >
              ADD TO CART
            </button>

            {/* Secondary Action: ADD PRECISION LENSES? CONTACT US (WHATSAPP CONCIERGE) */}
            {product.category !== "contact-lenses" && (
              <button
                type="button"
                onClick={handlePrescriptionWhatsApp}
                className="w-full bg-[#FAF3EB] hover:bg-[#F4E9DD] border border-[#E8DEC8] hover:border-[#25D366]/60 text-[#1A1816] p-3 sm:p-3.5 rounded-xl transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer shadow-2xs hover:shadow-xs active:scale-[0.99] group text-left"
                title="Send prescription details directly to our master optician on WhatsApp"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-white border border-[#E8DEC8] flex items-center justify-center text-[#C5A059] shrink-0 group-hover:border-[#C5A059] transition-colors shadow-2xs">
                    <Glasses className="w-4 h-4 sm:w-5 sm:h-5 text-[#C5A059]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-serif font-bold text-[13px] sm:text-[14px] text-[#0A251C] tracking-wide group-hover:text-[#C5A059] transition-colors">
                        Add Precision Lenses? Contact Us
                      </span>
                    </div>
                    <p className="text-[10px] sm:text-[11px] text-stone-500 font-sans truncate">
                      Zeiss · Essilor · Nikon · Single Vision &amp; Progressive Fitting
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-white text-[10px] sm:text-[11px] font-bold tracking-wider uppercase shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                  <WhatsAppIcon className="w-3.5 h-3.5 fill-current" />
                  <span className="hidden sm:inline">WhatsApp</span>
                </div>
              </button>
            )}

            {/* Real-Time Courier EDD & Serviceability Estimator */}
            <PincodeEstimator isRx={product.category !== "contact-lenses"} />

            {/* Coupon Box */}
            <div className="bg-[#FAF3EB] border border-[#E8DEC8] p-3 sm:p-3.5 rounded-xl flex items-center justify-between font-sans text-[12px] text-[#1A1816]">
              <div>
                <span>Use code </span>
                <span className="font-bold text-[#C5A059]">FLAT12</span>
                <span> for 12% off your order</span>
              </div>
              <button
                onClick={handleCopyCoupon}
                className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-[#1A1816] hover:text-[#C5A059] transition-colors cursor-pointer"
              >
                {copiedCoupon ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-600">COPIED</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>COPY</span>
                  </>
                )}
              </button>
            </div>

            {/* Trust Badges */}
            <div className="border border-[#E8DEC8] bg-white rounded-xl grid grid-cols-3 divide-x divide-[#E8DEC8] py-3 px-1 sm:px-2 shadow-2xs">
              <div className="flex flex-col items-center justify-center text-center px-1">
                <Truck className="w-5 h-5 text-[#0A251C] mb-1" />
                <span className="font-sans text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#1A1816]">
                  FAST SHIPPING
                </span>
                <span className="font-sans text-[9px] sm:text-[10px] text-neutral-500 mt-0.5">Ships in 48-72 Hrs</span>
              </div>

              <div className="flex flex-col items-center justify-center text-center px-1">
                <ShieldCheck className="w-5 h-5 text-[#0A251C] mb-1" />
                <span className="font-sans text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#1A1816]">
                  SECURE PAYMENT
                </span>
                <span className="font-sans text-[9px] sm:text-[10px] text-neutral-500 mt-0.5">100% Safe Checkout</span>
              </div>

              <div className="flex flex-col items-center justify-center text-center px-1">
                <RotateCcw className="w-5 h-5 text-[#0A251C] mb-1" />
                <span className="font-sans text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#1A1816]">
                  7-DAY EXCHANGE
                </span>
                <button
                  onClick={() => toggleAccordion("shipping")}
                  className="font-sans text-[9px] sm:text-[10px] text-neutral-500 underline hover:text-[#C5A059] mt-0.5 cursor-pointer"
                >
                  View Policy
                </button>
              </div>
            </div>

            {/* WhatsApp Concierge Banner */}
            <button
              onClick={handleWhatsAppChat}
              className="w-full bg-[#25D366] hover:bg-[#20bd5a] text-white py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-sans font-medium text-[12px] sm:text-[13px] transition-colors cursor-pointer shadow-xs active:scale-[0.99]"
            >
              <WhatsAppIcon className="w-4 h-4 text-white" />
              <span>Have questions or need live pictures? Chat with us.</span>
            </button>

            {/* Rating & Reviews Row */}
            <div className="border border-[#E8DEC8] bg-white rounded-xl px-4 py-2.5 flex items-center justify-between font-sans text-[12px] shadow-2xs">
              <div className="flex items-center gap-1.5 text-[#1A1816]">
                <div className="flex items-center gap-0.5">
                  {[...Array(5)].map((_, i) => {
                    const currentScore = Number(product.rating || 4.8);
                    const isFilled = i < Math.floor(currentScore);
                    return (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          isFilled
                            ? "fill-[#C5A059] text-[#C5A059]"
                            : "fill-neutral-200 text-neutral-300"
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="font-bold ml-1">
                  {Number(product.rating || 4.8).toFixed(1)} / 5
                </span>
              </div>
              <span className="text-[#716B64] text-xs">
                Based on {product.reviewCount || 24} verified ratings
              </span>
            </div>

            {/* Specifications Section: INFORMATION */}
            <div className="pt-1">
              <h2 className="font-sans text-[11px] sm:text-[12px] font-bold uppercase tracking-[0.18em] text-[#1A1816] mb-2">
                INFORMATION
              </h2>
              <div className="border border-[#E8DEC8] bg-white rounded-xl divide-y divide-[#E8DEC8] font-sans text-[11px] overflow-hidden shadow-2xs">
                {product.contactLensSpecs ? (
                  <>
                    <div className="grid grid-cols-2 px-3.5 py-2">
                      <span className="text-neutral-500 font-normal">Pack Size</span>
                      <span className="font-bold text-right text-[#1A1816]">
                        {product.contactLensSpecs.packSize || "30 Lenses Pack"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 px-3.5 py-2">
                      <span className="text-neutral-500 font-normal">Wearing Schedule</span>
                      <span className="font-bold text-right text-[#1A1816]">
                        {product.contactLensSpecs.wearingSchedule || "Daily Disposable"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 px-3.5 py-2">
                      <span className="text-neutral-500 font-normal">Base Curve (BC)</span>
                      <span className="font-bold text-right text-[#1A1816]">
                        {product.contactLensSpecs.baseCurve || "8.6 mm"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 px-3.5 py-2">
                      <span className="text-neutral-500 font-normal">Water Content</span>
                      <span className="font-bold text-right text-[#1A1816]">
                        {product.contactLensSpecs.waterContent || "56%"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 px-3.5 py-2">
                      <span className="text-neutral-500 font-normal">Material</span>
                      <span className="font-bold text-right text-[#1A1816]">
                        {product.contactLensSpecs.material || product.material || "Silicone Hydrogel"}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 px-3.5 py-2">
                      <span className="text-neutral-500 font-normal">Lens Size</span>
                      <span className="font-bold text-right text-[#1A1816]">
                        {product.specs?.lensWidth || 54} mm
                      </span>
                    </div>
                    <div className="grid grid-cols-2 px-3.5 py-2">
                      <span className="text-neutral-500 font-normal">Nose Bridge Length</span>
                      <span className="font-bold text-right text-[#1A1816]">
                        {product.specs?.bridgeWidth || 18} mm
                      </span>
                    </div>
                    <div className="grid grid-cols-2 px-3.5 py-2">
                      <span className="text-neutral-500 font-normal">Temple Length</span>
                      <span className="font-bold text-right text-[#1A1816]">
                        {product.specs?.templeLength || 145} mm
                      </span>
                    </div>
                    {formattedRimType && (
                      <div className="grid grid-cols-2 px-3.5 py-2">
                        <span className="text-neutral-500 font-normal">Rim Construction</span>
                        <span className="font-bold text-right text-[#1A1816]">
                          {formattedRimType}
                        </span>
                      </div>
                    )}
                    <div className="grid grid-cols-2 px-3.5 py-2">
                      <span className="text-neutral-500 font-normal">Gender</span>
                      <span className="font-bold text-right text-[#1A1816] uppercase">
                        {product.gender || "UNISEX"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 px-3.5 py-2">
                      <span className="text-neutral-500 font-normal">Material</span>
                      <span className="font-bold text-right text-[#1A1816]">
                        {formattedMaterial}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 px-3.5 py-2">
                      <span className="text-neutral-500 font-normal">Shape</span>
                      <span className="font-bold text-right text-[#1A1816]">
                        {formattedShape}
                      </span>
                    </div>
                  </>
                )}
                <div className="grid grid-cols-2 px-3.5 py-2">
                  <span className="text-neutral-500 font-normal">Country of Origin</span>
                  <span className="font-bold text-right text-[#1A1816]">
                    {product.specs?.countryOfOrigin || countryOfOrigin}
                  </span>
                </div>
                {product.packageDimensions && (
                  <div className="grid grid-cols-2 px-3.5 py-2">
                    <span className="text-neutral-500 font-normal">Package Dimensions</span>
                    <span className="font-bold text-right text-[#1A1816]">
                      {product.packageDimensions.lengthCm}x{product.packageDimensions.breadthCm}x{product.packageDimensions.heightCm} cm ({product.packageDimensions.weightKg} kg)
                    </span>
                  </div>
                )}
                {/* Authenticity Guarantee */}
                <div className="grid grid-cols-2 px-3.5 py-2 bg-neutral-50/50">
                  <span className="text-neutral-500 font-normal">Authenticity</span>
                  <span className="font-bold text-right text-[#1A1816]">
                    100% Certified Original
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Related Products Section */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#E8DEC8]">
            <div className="text-center mb-8">
              <span className="text-xs uppercase tracking-[0.2em] text-[#C5A059] font-bold block mb-1">
                CURATED EYEWEAR COMPLEMENTS
              </span>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#1A1816] uppercase">
                YOU MAY ALSO ADMIRE
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </section>

      {/* 4. Modals */}
      {isCustomizerOpen && (
        <LensCustomizerModal
          product={product}
          onClose={() => setIsCustomizerOpen(false)}
          onConfirmLensConfig={handleConfirmLensConfig}
        />
      )}

      {/* 5. Mobile Sticky Bottom Buy Dock */}
      <aside aria-label="Mobile purchase bar" className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-[#E8DEC8] px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] flex items-center justify-between gap-3 safe-area-pb">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-11 h-11 rounded-lg bg-[#FCFAF7] border border-[#E8DEC8] shrink-0 p-1 flex items-center justify-center overflow-hidden">
            <img
              src={getHdImageUrl(currentImage)}
              alt={product.name}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-[#1A1816] truncate leading-tight uppercase">
              {product.name}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs sm:text-sm font-bold text-[#0A251C]">
                {formatCurrency(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-[10px] text-neutral-400 line-through">
                  {formatCurrency(product.originalPrice)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {product.category !== "contact-lenses" && (
            <button
              onClick={handlePrescriptionWhatsApp}
              className="px-2.5 sm:px-3 py-2 rounded-xl border border-[#25D366]/40 bg-[#FAF3EB] hover:bg-[#F4E9DD] text-[#0A251C] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-2xs"
              title="Add Precision Lenses on WhatsApp"
              aria-label="Add Precision Lenses on WhatsApp"
            >
              <Glasses className="w-3.5 h-3.5 text-[#C5A059]" />
              <span className="hidden min-[380px]:inline">Precision Lenses</span>
              <span className="min-[380px]:hidden">+Rx</span>
              <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
            </button>
          )}
          <button
            onClick={handleAddToCart}
            className="bg-[#0A251C] hover:bg-[#C5A059] text-white py-2.5 px-4 rounded-xl text-[11px] font-bold uppercase tracking-wider shadow-sm cursor-pointer active:scale-95"
            aria-label="Add to cart"
          >
            Add To Cart
          </button>
        </div>
      </aside>
    </div>
  );
};
