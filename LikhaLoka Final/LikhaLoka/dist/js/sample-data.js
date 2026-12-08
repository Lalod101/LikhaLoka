"use strict";

// Shared namespace. Each functionality below owns its own state and functions.
window.LikhaLoka = {};

(function (app) {
  const seed = {
    artisans: [
      {
        id: "a1",
        name: "Mila's Hablon Studio",
        location: "Miagao, Iloilo",
        specialization: "Independent hablon weaving",
        biography:
          "A fictional independent weaver profile showcasing hablon shawls, scarves, and table runners made with traditional loom techniques.",
      },
      {
        id: "a2",
        name: "Rosa's Patadyong Loom",
        location: "Oton, Iloilo",
        specialization: "Patadyong weaving",
        biography:
          "A fictional solo maker profile featuring handwoven patadyong, sashes, and small hablon accessories.",
      },
      {
        id: "a3",
        name: "Juan's Cagbang Pottery",
        location: "Cagbang, Miagao, Iloilo",
        specialization: "Traditional clay pottery",
        biography:
          "A fictional independent pottery profile presenting traditional earthenware, such as jars, cooking pots, and clay kitchenware.",
      },
    ],
    products: [
      {
        id: "p1",
        name: "Hablon shawl",
        artisanId: "a1",
        category: "Textiles",
        location: "Miagao, Iloilo",
        materials: "Handwoven hablon",
        description:
          "A sample hablon shawl with a soft drape and traditional-inspired woven pattern.",
        image: "assets/placeholder.svg",
        status: "Published",
      },
      {
        id: "p2",
        name: "Hablon patadyong",
        artisanId: "a2",
        category: "Textiles",
        location: "Oton, Iloilo",
        materials: "Handwoven hablon",
        description:
          "A sample handwoven patadyong inspired by Panay Island textile traditions.",
        image: "assets/placeholder.svg",
        status: "Published",
      },
      {
        id: "p3",
        name: "Banga (water jar)",
        artisanId: "a3",
        category: "Pottery",
        location: "Miagao, Iloilo",
        materials: "Clay (earthenware)",
        description:
          "A sample traditional-style earthenware water jar representing Iloilo pottery heritage.",
        image: "assets/placeholder.svg",
        status: "Published",
      },
    ],
    inquiries: [],
  };

  app.sampleData = seed;
})(window.LikhaLoka);
