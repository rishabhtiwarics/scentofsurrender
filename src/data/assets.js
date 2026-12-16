import productData from "./products.json";

const assetModules = import.meta.glob(["../IMG/*", "../IMG/**/*"], {
  eager: true,
  import: "default",
  query: "?url",
});

export const img = (path) => assetModules[`../IMG/${path}`];

export const heroSlides = [
  {
    src: img("bannerhome/bnnrhome1.webp"),
    mobileSrc: img("bannerhome/mobilebnnrhome1.webp"),
    alt: "SOS Scent of Surrender home banner",
  },
  {
    src: img("bannerhome/bnnrhome2.webp"),
    mobileSrc: img("bannerhome/mobilebnnrhome2.webp"),
    alt: "SOS Liquid Gold Eau de Parfum",
  },
  {
    src: img("bannerhome/bnnrhome3.webp"),
    mobileSrc: img("bannerhome/mobilebnnrhome3.webp"),
    alt: "SOS fragrance collection",
  },
];

export const products = productData.map((product) => ({
  ...product,
  src: img(product.image),
}));

export const instagramPosts = [
  img("instragram/inst1.webp"),
  img("instragram/inst2.webp"),
  img("instragram/inst3.webp"),
  img("instragram/inst4.webp"),
  img("instragram/inst5.webp"),
  img("instragram/inst6.webp"),
  img("instragram/inst7.webp"),
  img("instragram/inst8.webp"),
];

export const middleVideo = img("middlevideo/video1.webm");
export const instagramVideo = img("instragram/instvideo.webm");
export const homeBannerPoster = img("homemdbnner.webp");
