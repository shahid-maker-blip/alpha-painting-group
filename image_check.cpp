
/*
====================================================
ALPHA PAINTING GROUP
Image Asset Validator
C++17
====================================================

Purpose:
1. Check whether required images exist.
2. Identify missing image files.
3. Validate website image directory.
4. Display a final validation report.

Build:
g++ -std=c++17 image_check.cpp -o image_check

Run:
./image_check
*/

#include <filesystem>
#include <iostream>
#include <string>
#include <vector>

namespace fs = std::filesystem;


// ==================================================
// 1. IMAGE FILE STRUCTURE
// ==================================================

int main() {

    const std::vector<std::string> requiredImages = {

        // Website logo
        "assets/images/apg-logo.png",

        // About page
        "assets/images/about-painting.jpg",

        // Project gallery
        "assets/images/project-1.jpg",
        "assets/images/project-2.jpg",
        "assets/images/project-3.jpg",
        "assets/images/project-4.jpg",
        "assets/images/project-5.jpg",
        "assets/images/project-6.jpg",
        "assets/images/project-7.jpg",
        "assets/images/project-8.jpg",
        "assets/images/project-9.jpg",

        // Testimonials
        "assets/images/alamdar.jpg",
        "assets/images/ali.jpg",

        // Blog images
        "assets/images/blog-interior.jpg",
        "assets/images/blog-exterior.jpg",
        "assets/images/blog-finish.jpg",
        "assets/images/blog-curb-appeal.jpg",
        "assets/images/blog-coating.jpg",
        "assets/images/blog-bedroom.jpg"
    };


    // ==================================================
    // 2. VALIDATION
    // ==================================================

    int total = 0;
    int existing = 0;
    int missing = 0;

    std::cout << "\n";
    std::cout << "========================================\n";
    std::cout << "   ALPHA PAINTING GROUP\n";
    std::cout << "   IMAGE ASSET VALIDATOR\n";
    std::cout << "========================================\n\n";


    if (!fs::exists("assets/images") ||
        !fs::is_directory("assets/images")) {

        std::cout << "[ERROR] Image directory not found!\n";
        std::cout << "Expected: assets/images/\n";

        return 1;
    }


    // ==================================================
    // 3. CHECK EACH IMAGE
    // ==================================================

    for (const auto& image : requiredImages) {

        ++total;

        if (fs::exists(image) && fs::is_regular_file(image)) {

            std::cout << "[OK]      " << image << '\n';
            ++existing;

        } else {

            std::cout << "[MISSING] " << image << '\n';
            ++missing;

        }
    }


    // ==================================================
    // 4. FINAL REPORT
    // ==================================================

    std::cout << "\n";
    std::cout << "========================================\n";
    std::cout << "           VALIDATION REPORT\n";
    std::cout << "========================================\n";

    std::cout << "Total Images : " << total << '\n';
    std::cout << "Available    : " << existing << '\n';
    std::cout << "Missing      : " << missing << '\n';

    std::cout << "========================================\n";

    if (missing == 0) {

        std::cout << "\nSUCCESS: All image assets are available!\n";

    } else {

        std::cout << "\nWARNING: Some image assets are missing.\n";

    }

    std::cout << "\n";

    return missing == 0 ? 0 : 1;
}
