export const products = [
  {
    slug: "rigid-boxes",
    name: "Rigid boxes",
    model: "Sola",
    img: "main",
    alt: "Vermilion Sola lid with gilded waves over a claret gift box",
    colour: "Clementine",
    size: [240, 185, 65],
    board: "2 mm wrapped greyboard",
    use: "Gifts, cosmetics and keepsakes",
    description:
      "A wrapped base with a separate lift-off lid. Choose a snug paper insert to keep small pieces in place, or leave the interior open for tissue and a handwritten note.",
  },
  {
    slug: "mailers",
    name: "Mailers",
    model: "Moro",
    img: "mailer",
    alt: "Open cobalt Moro mailer with lavender tissue",
    colour: "Cobalt",
    size: [300, 220, 95],
    board: "E-flute corrugated board",
    use: "E-commerce and subscriptions",
    description:
      "A single sheet folds into a sturdy postal box with a hinged lid and locking tabs. Print the inside for a message that only appears when the parcel opens.",
  },
  {
    slug: "cartons",
    name: "Folding cartons",
    model: "Olea",
    img: "carton",
    alt: "Two olive green Olea perfume cartons with gold botanical details",
    colour: "Sage",
    size: [70, 60, 165],
    board: "350 gsm folding boxboard",
    use: "Fragrance, skincare and retail",
    description:
      "A light, creased carton that stores flat and takes its shape on the packing line. A tuck top makes it easy to open on the shop floor.",
  },
];
export type Product = (typeof products)[number];
export const colours: Record<string, string> = {
  Clementine: "#ed5021",
  Claret: "#761535",
  Cobalt: "#233aba",
  Sage: "#889369",
  Ivory: "#ffedce",
};
export const finishes = ["Matte", "Gloss", "Gold foil"];
export const steps = [
  [
    "Start with the product",
    "Tell us what goes inside, how it travels and how many boxes you need. We use the internal dimensions to select a structure.",
  ],
  [
    "Check the fit",
    "A plain paper prototype lets you test the fit, the opening and the way the product sits before you commit to print.",
  ],
  [
    "Approve the finish",
    "We map the artwork to the folds and mark every foil and gloss area on a proof for your sign-off.",
  ],
  [
    "Print and assemble",
    "The approved sheets are printed, cut and creased. We check the first assembled box against the proof before packing the full run.",
  ],
];
export const finishesInfo = [
  [
    "Matte",
    "A soft, low-glare surface that lets small type and quiet colours take the lead.",
  ],
  [
    "Gloss",
    "A smooth, reflective layer that brings depth to dark inks and saturated colour.",
  ],
  [
    "Gold foil",
    "A heated die presses a thin metallic film into the paper. Use it for names, fine lines and details that catch the light.",
  ],
];
