// Shared minimal SiteSpec fixture for unit tests. Deliberately raw (the shape
// an LLM might emit) so tests also exercise sanitizeSpec's default-filling.

export function rawSpecFixture() {
  return {
    version: 1,
    locale: "en",
    brand: {
      name: "Test Cafe",
      tagline: "Coffee first",
      logoText: "TC",
      colors: { primary: "#6366F1", secondary: "#22D3EE" },
      font: "modern",
      theme: "dark",
    },
    nav: [
      { label: "Home", pageSlug: "home" },
      { label: "Contact", pageSlug: "contact" },
    ],
    pages: [
      {
        slug: "home",
        title: "Home",
        sections: [
          { id: "hero-1", type: "hero", props: { title: "Hello world", subtitle: "Great coffee" } },
          { id: "feat-1", type: "features", props: { title: "Features", items: [{ title: "Fast" }] } },
        ],
      },
      {
        slug: "contact",
        title: "Contact",
        sections: [
          {
            id: "contact-1",
            type: "contact",
            props: { title: "Contact", email: "", phone: "", address: "", hours: "" },
          },
        ],
      },
    ],
    footer: { columns: [], copyright: "© 2026 Test Cafe" },
  };
}
