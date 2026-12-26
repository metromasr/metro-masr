// Illustrative images only: the collected headlines carry no photo of their
// own, so a story shows its section's stand-in picture, labelled as such.
const BY_SECTION: Record<string, string> = {
  masr: "/img/cairo.jpg",
  breaking: "/img/newcapital.jpg",
  politics: "/img/tahrir.jpg",
  economy: "/img/canal.jpg",
  sports: "/img/stadium.jpg",
  tech: "/img/serverroom.jpg",
  governorates: "/img/nile.jpg",
  world: "/img/pyramids.jpg",
  culture: "/img/opera.jpg",
  misc: "/img/bookfair.jpg",
  transport: "/img/metro3.jpg",
  metro: "/img/train-detail.jpg",
};

export function imageFor(section: string) {
  return BY_SECTION[section] ?? "/img/cairo.jpg";
}
