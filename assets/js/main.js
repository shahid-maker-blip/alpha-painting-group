
"use strict";

/* ==========================================
   ALPHA PAINTING GROUP
   Main JavaScript
========================================== */


/* 1. MOBILE NAVIGATION */

document.addEventListener("DOMContentLoaded", () => {
    const menuButton = document.querySelector(".menu-toggle");
    const navigation = document.querySelector(".nav-links");

    if (menuButton && navigation) {
        menuButton.addEventListener("click", () => {
            const isOpen = navigation.classList.toggle("open");

            menuButton.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

            menuButton.textContent = isOpen ? "Close" : "Menu";
        });

        // Close menu after selecting a page.
        navigation.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => {
                navigation.classList.remove("open");

                menuButton.setAttribute(
                    "aria-expanded",
                    "false"
                );

                menuButton.textContent = "Menu";
            });
        });
    }


    /* 2. PROJECT GALLERY */

    const galleryItems = document.querySelectorAll(".gallery-item");

    galleryItems.forEach((item) => {
        item.addEventListener("click", (event) => {
            const image = item.querySelector("img");

            if (!image) return;

            if (!item.getAttribute("href")) {
                event.preventDefault();
                window.open(image.src, "_blank", "noopener");
            }
        });
    });

});
