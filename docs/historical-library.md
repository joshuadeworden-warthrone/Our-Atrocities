# The Historical Library: how an old book is added

Real books about magic, shown page by page in the Sanctuary, at `sanctuary.html#inside=books`. A book has its own address (`#book=magus`) and so has each of its pages (`#book=magus-172`). It opens at the Workbench and is free.

- **The shelf** is `data/books.json`: the order of the books, the words of the front page, and the two pages that are laid side by side.
- **Each book** is `data/books/<id>.json`: its record, and the pages we explain.
- **The page** is `assets/js/sanctuary/books.js` with `assets/css/sanctuary-books.css`, fetched when someone opens it. `scripts/build_sanctuary.py` (`check_book`, `bookshelf`) checks every book, writes `assets/sanctuary/books.json` and gives the books to Theia.
- **The scans** of the pages we explain are our own copies in `assets/sanctuary/books/`, with what a machine read on all pages (`<id>.words.json`). `scripts/make_books.py` fetches them; run it by hand after adding a page.

A page number in an address counts the pictures of the scan, not the numbers printed in the book, because the plates and the covers have none.

## A book

Every text is a pair, `[English, Spanish]`. The record has fifteen parts and all are needed: `title`, `author`, `certain` (how sure that is), `written`, `printed`, `earliest` (the oldest copy known), `language`, `origin`, `matters`, `context`, `pictures`, `copy` (which copy this is and where it stands), `rights`, `evidence` and `disputes`. A book that names a famous author without proof says so in `author` itself.

`scan` is the number of the scan at Wellcome Collection and `work` its page in the catalogue. `sources` were opened, and each says how far it was read and what it was used for.

## A page

| Part | What it is |
| --- | --- |
| `n`, `printed`, `name`, `kind` | The picture, the page as the book numbers it, our name for it, and whether it is text or a plate |
| `text`, `lang`, `rtl` | What is printed, copied out by eye with its old spelling and its mistakes. A list of lists is a table |
| `partial` | Which part of the page was not copied, if any |
| `plain` | What it says, in the words of today. This is ours, and the page says so |
| `summary` | True where `plain` only sums up |
| `notes` | `[x, y, [en, es]]`: a note and its place on the scan, in percent. Put the pin beside what it points at, never on it |
| `words` | Old words and what they mean here |

Three rules:

1. **Copy what stands there.** If the printer was wrong, the copy is wrong too, and a note says so. Compute every table before claiming that it adds up.
2. **Keep the voices apart.** Print, machine reading, plain words and notes each have their own heading. Never mix a note into the text of the book.
3. **Say what a claim rests on.** "The book says" is not "it is so". No page promises that a seal, a square or a spirit works.

## The other pages

A book has hundreds of pages that we do not explain. They come straight from Wellcome Collection in London, which then learns the reader's internet address. So the page asks first, once, and remembers the answer in the browser (`books.far`). Nothing is asked of another server before that. Their text is what a machine read; the search counts the old long s, which machines read as f, as an s.

## Not done yet

- Three books, all printed in English between 1651 and 1889. Manuscripts by hand, and books from outside Christian Europe, are missing. Each needs a scan with clear rights.
- No scholar, no reader of Hebrew and no native Spanish reader has reviewed the copies, the plain words or the notes.
- Not tried on a real phone, in Safari or Firefox, or with a screen reader.
