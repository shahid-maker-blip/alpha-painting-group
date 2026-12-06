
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

            // Allow the browser to open the linked image.
            // Prevent default only if there is no image URL.
            if (!item.getAttribute("href")) {
                event.preventDefault();
                window.open(image.src, "_blank", "noopener");
            }
        });
    });


    /* 3. CONTACT FORM */

    const contactForm = document.querySelector("#contact-form");
    const formStatus = document.querySelector("#form-status");

    if (contactForm) {
        contactForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (!contactForm.reportValidity()) {
                return;
            }

            const submitButton = contactForm.querySelector(
                'button[type="submit"]'
            );

            const formData = Object.fromEntries(
                new FormData(contactForm).entries()
            );

            if (formStatus) {
                formStatus.textContent = "Sending your enquiry...";
            }

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Sending...";
            }

            try {
                const response = await fetch("/api/contact", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(formData)
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.detail || "Unable to send your enquiry."
                    );
                }

                if (formStatus) {
                    formStatus.textContent =
                        "Thank you! Your enquiry has been received.";
                }

                contactForm.reset();

            } catch (error) {
                console.error("Contact form error:", error);

                if (formStatus) {
                    formStatus.textContent =
                        error.message ||
                        "Something went wrong. Please try again.";
                }

            } finally {
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = "Send Enquiry";
                }
            }
        });
    }

});
