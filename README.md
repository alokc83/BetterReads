# BetterReads - Chrome Extension for Goodreads

**BetterReads** is a Chrome extension that helps you find your next 5-star read by filtering out clutter on Goodreads. It hides books that don't meet your quality standards, such as those with too few ratings or a low average score, and displays a "Weighted Rating" to help you identify truly highly-rated books.

## Why BetterReads?

Goodreads is fantastic, but sometimes it's hard to distinguish between a hidden gem and a book with a skewed rating. A book with a 5.0 average but only 2 ratings isn't the same as a 4.5 average with 100,000 ratings.

BetterReads solves this by:
*   **Filtering by Popularity:** Automatically hiding books with fewer than `X` ratings (default: 10,000).
*   **Filtering by Quality:** Automatically hiding books with an average rating below `Y` (default: 4.0 stars).
*   **Weighted Ratings:** displaying a Bayesian average score for every book, giving you a statistically more accurate representation of its true reception.

## Features

*   **Configurable Filters:** Set your own thresholds for minimum number of ratings and minimum average score via the popup menu.
*   **Real-time Filtering:** Works instantly on Goodreads search results, shelves, and lists.
*   **Weighted Rating Badge:** Adds a clean "WR" badge next to book titles.
*   **Dark Mode Support:** The badges automatically adapt to light and dark backgrounds.

## Installation

### Method 1: Chrome Web Store (Coming Soon)
*Link will be added once published.*

### Method 2: Manual Installation (Developer Mode)
If you want to use the extension right now or contribute to development:

1.  **Download the Code:**
    *   Clone this repository: `git clone https://github.com/alok/BetterReads.git`
    *   *OR* Download the ZIP from the "Code" button above and extract it.
2.  **Open Chrome Extensions:**
    *   Go to `chrome://extensions/` in your Chrome browser.
3.  **Enable Developer Mode:**
    *   Toggle the **Developer mode** switch in the top-right corner.
4.  **Load Unpacked:**
    *   Click the **Load unpacked** button in the top-left.
    *   Select the folder where you downloaded/extracted BetterReads (the folder containing `manifest.json`).
5.  **Done!** The BetterReads icon should appear in your toolbar.

## Usage

1.  Click the **BetterReads icon** in your Chrome toolbar.
2.  **Min Ratings Count:** Enter the minimum number of ratings a book must have to be shown (e.g., 5000).
3.  **Min Average Rating:** Enter the minimum average stars (e.g., 4.2).
4.  Click **Save Settings**.
5.  Refresh any Goodreads page to see the filters in action!

## Project Structure

*   `manifest.json`: Extension configuration (Manifest V3).
*   `scripts/`: Content scripts that run on Goodreads pages (`filter.js`).
*   `popup/`: The settings UI (`popup.html`, `popup.css`, `popup.js`).
*   `icons/`: Application icons.

## License

[MIT](LICENSE)
