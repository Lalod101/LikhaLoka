"use strict";

// Shared namespace. Each functionality below owns its own state and functions.
window.LikhaLoka = {};

(function (app) {
  const seed = {
    artisans: [
      {
        id: "a1",
        name: "Baraclayan Weavers Association",
        location: "Barangay Baraclayan, Miagao, Iloilo",
        specialization: "Hablon weaving",
        biography:
          "A weavers’ association in Barangay Baraclayan, Miagao, known for handwoven hablon. The group began in June 2018 and produces hablon patadyong, shawls, leis, cloth and table runners.",
        source: "https://www.pna.gov.ph/articles/1149559",
      },
      {
        id: "a2",
        name: "Indag-an Multipurpose Cooperative",
        location: "Barangay Indag-an, Miagao, Iloilo",
        specialization: "Hablon weaving",
        biography:
          "A cooperative of mostly women weavers in Miagao. Besides hablon cloth, it makes shawls, handkerchiefs and table runners, and was reported in 2023 to be able to produce 2,240 shawls in a month.",
        source: "https://dti.gov.ph/regions/region-6/region-6-news/canadian-ambassador-trade-commissioners-visit-to-miagao-iloilo-empowering-women-indag-mpc",
      },
      {
        id: "a3",
        name: "Potters of Barangay Cagbang",
        location: "Barangay Cagbang, Miagao, Iloilo",
        specialization: "Traditional earthenware",
        biography:
          "A mountain village about 40 kilometers south of Iloilo City, known as the only source in the province of traditional earthenware such as the banga (water jar), kalan (stove) and kulon (cooking pot). Pottery here is both heritage and livelihood.",
        source: "https://coverstory.ph/2025/10/13/pottery-is-part-of-the-heritage-and-survival-of-this-mountain-village/",
      },
      {
        id: "a4",
        name: "Amosons Pottery",
        location: "Barangay San Diego, Lemery, Iloilo",
        specialization: "Pottery",
        biography:
          "A pottery business that the University of the Philippines Visayas heritage mapping project describes as dedicated to preserving traditional pottery-making in Lemery.",
        source: "https://cmpg.upv.edu.ph/?p=8115",
      },
      {
        id: "a5",
        name: "Basket makers of Barangay Batuan",
        location: "Barangay Batuan, Balasan, Iloilo",
        specialization: "Basket making",
        biography:
          "Basket making is a traditional craft in Barangay Batuan, Balasan, according to the University of the Philippines Visayas heritage mapping project. More about the makers will be added with their participation.",
        source: "https://cmpg.upv.edu.ph/heritage-category/intangible-cultural-heritage/traditional-craftsmanship-intangible-cultural-heritage/",
      },
      {
        id: "a6",
        name: "Bamboo blind makers of Barangay Mainguit",
        location: "Barangay Mainguit, Badiangan, Iloilo",
        specialization: "Bamboo blind making",
        biography:
          "Bamboo blind making is a traditional craft in Barangay Mainguit, Badiangan, according to the University of the Philippines Visayas heritage mapping project. More about the makers will be added with their participation.",
        source: "https://cmpg.upv.edu.ph/heritage-category/intangible-cultural-heritage/traditional-craftsmanship-intangible-cultural-heritage/",
      },
    ],
    products: [
      {
        id: "p1",
        name: "Hablon shawl",
        artisanId: "a2",
        category: "Textiles",
        location: "Miagao, Iloilo",
        materials: "Handwoven hablon; fibers to be confirmed with the weavers",
        description:
          "Hablon is the traditional handwoven textile of Iloilo, made on a loom. Shawls are among the main products of the Indag-an weavers in Miagao.",
        image: "assets/placeholder.svg",
        status: "Published",
      },
      {
        id: "p2",
        name: "Hablon patadyong",
        artisanId: "a1",
        category: "Textiles",
        location: "Miagao, Iloilo",
        materials: "Handwoven hablon; fibers to be confirmed with the weavers",
        description:
          "The patadyong is a traditional wraparound cloth of Panay Island. The Baraclayan weavers produce hablon patadyong on the loom.",
        image: "assets/placeholder.svg",
        status: "Published",
      },
      {
        id: "p3",
        name: "Hablon table runner",
        artisanId: "a2",
        category: "Textiles",
        location: "Miagao, Iloilo",
        materials: "Handwoven hablon; fibers to be confirmed with the weavers",
        description:
          "A handwoven table runner, one of the hablon products made by the weavers of Indag-an, Miagao.",
        image: "assets/placeholder.svg",
        status: "Published",
      },
      {
        id: "p4",
        name: "Banga (water jar)",
        artisanId: "a3",
        category: "Pottery",
        location: "Miagao, Iloilo",
        materials: "Clay (earthenware)",
        description:
          "The banga is a traditional earthenware water jar, one of the pieces made by the potters of Barangay Cagbang.",
        image: "assets/placeholder.svg",
        status: "Published",
      },
      {
        id: "p5",
        name: "Kalan (clay stove)",
        artisanId: "a3",
        category: "Pottery",
        location: "Miagao, Iloilo",
        materials: "Clay (earthenware)",
        description:
          "The kalan is a traditional earthenware stove, made by the potters of Barangay Cagbang.",
        image: "assets/placeholder.svg",
        status: "Published",
      },
      {
        id: "p6",
        name: "Kulon (cooking pot)",
        artisanId: "a3",
        category: "Pottery",
        location: "Miagao, Iloilo",
        materials: "Clay (earthenware)",
        description:
          "The kulon is a traditional earthenware cooking pot, made by the potters of Barangay Cagbang.",
        image: "assets/placeholder.svg",
        status: "Published",
      },
      {
        id: "p7",
        name: "Handcrafted clay pot",
        artisanId: "a4",
        category: "Pottery",
        location: "Lemery, Iloilo",
        materials: "Clay",
        description:
          "A handcrafted pot from Amosons Pottery in Lemery, which works to keep traditional pottery-making alive.",
        image: "assets/placeholder.svg",
        status: "Published",
      },
      {
        id: "p8",
        name: "Handwoven basket",
        artisanId: "a5",
        category: "Woven goods",
        location: "Balasan, Iloilo",
        materials: "To be confirmed with the makers",
        description:
          "Basket making is a traditional craft in Barangay Batuan, Balasan. Details about the materials and weaving process will be added with the makers.",
        image: "assets/placeholder.svg",
        status: "Published",
      },
      {
        id: "p9",
        name: "Bamboo blind",
        artisanId: "a6",
        category: "Woven goods",
        location: "Badiangan, Iloilo",
        materials: "Bamboo",
        description:
          "Bamboo blind making is a traditional craft in Barangay Mainguit, Badiangan. Details about the process will be added with the makers.",
        image: "assets/placeholder.svg",
        status: "Published",
      },
    ],
    inquiries: [],
  };

  app.sampleData = seed;
})(window.LikhaLoka);
