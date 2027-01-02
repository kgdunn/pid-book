# Makefile for Sphinx documentation
#

# You can set these variables from the command line.
# Add "-W" to cause warnings to turn into errors.
SPHINXOPTS    = -E -j auto
RELAXOPTS     = -E
SPHINXBUILD   = uv run sphinx-build
PAPER         =
BUILDDIR      = _build

# Internal variables.
PAPEROPT_a4     = -D latex_paper_size=a4
PAPEROPT_letter = -D latex_paper_size=letter
ALLSPHINXOPTS   = -d $(BUILDDIR)/doctrees $(PAPEROPT_$(PAPER)) $(SPHINXOPTS) .
ALLRELAXEDOPTS  =  -d $(BUILDDIR)/doctrees $(PAPEROPT_$(PAPER)) $(RELAXOPTS) .

.PHONY: help setup clean clean-all html dirhtml singlehtml pickle json htmlhelp epub latex latexpdf text gettext linkcheck serve pre-commit-install pre-commit-run check-code check-code-chapter check-code-file record-output check-run-deps check-browser check-factorial-links

.DEFAULT_GOAL := latexpdf

help:
	@echo "Process Improvement using Data — make targets"
	@echo
	@echo "Primary:"
	@echo "  html       Build the HTML book (also runs Pagefind for search)"
	@echo "  latexpdf   Build the PDF — needs LaTeX (this is the default target)"
	@echo "  latex      Build the LaTeX sources only, without running pdflatex"
	@echo "  epub       Build the EPUB"
	@echo "  text       Build the plain-text output"
	@echo
	@echo "Development:"
	@echo "  setup               Install uv and sync dependencies"
	@echo "  serve               Serve the built HTML at http://localhost:8080"
	@echo "  linkcheck           Check all external links"
	@echo "  pre-commit-install  Install the pre-commit git hook"
	@echo "  pre-commit-run      Run every pre-commit hook over the tree"
	@echo "  check-code          Execute every Python case in the book against process-improve"
	@echo "  check-code-chapter  One chapter, verbose: make check-code-chapter CHAPTER=least-squares-modelling"
	@echo "  check-code-file     One RST file (after the files before it): make check-code-file FILE=path.rst"
	@echo "  check-run-deps      Prove the Run in browser plans: CHAPTER=... for one chapter"
	@echo "  check-browser       Click every Run in browser button in headless Chromium (after make html)"
	@echo "  check-interactive   Use every interactive tool in headless Chromium (after make html)"
	@echo "  clean               Remove build artifacts"
	@echo "  clean-all           Also remove the venv and lockfile"
	@echo
	@echo "Set PAPER=a4 or PAPER=letter for the LaTeX targets."
	@echo "Set CHECK_WITH='process-improve[all] @ git+https://github.com/kgdunn/process-improve@main'"
	@echo "to run the code checks against the library's main branch instead of the PyPI release."



clean: 		## Remove build artifacts
	rm -rf $(BUILDDIR)
	find . -name '*.pyc' -exec rm -f {} +
	find . -name '*.pyo' -exec rm -f {} +
	find . -name '*~' -exec rm -f {} +
	find . -name '__pycache__' -exec rm -fr {} +
	find . -name '*.egg-info' -exec rm -fr {} +
	find . -name '*.egg' -exec rm -f {} +

clean-all: clean	## Also remove the virtualenv and lockfile (forces a re-resolve next setup)
	rm -rf .venv/ lib/ lib64/ bin/
	rm -f uv.lock

setup:		## Bootstrap the toolchain: install uv, create .venv, sync deps from pyproject.toml + uv.lock
	@command -v uv >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh
	uv python install
	uv sync
	@command -v latexmk >/dev/null 2>&1 || { \
		echo "WARNING: latexmk not found. 'make latexpdf' will not work."; \
		echo "Install it with:  sudo apt-get install texlive-full latexmk"; \
		echo "  (or on Fedora:  sudo dnf install texlive-scheme-full latexmk)"; \
	}

# -- Executable book ----------------------------------------------------------
# Every ``.. code-block:: python`` and every ``.. literalinclude::`` of a .py
# file is executed against the installed process-improve, chapter by chapter, by
# tools/check_code_blocks.py. The checker's dependencies are layered onto the
# project environment with ``uv run --with`` so uv.lock does not change; the
# default is the PyPI release, which is what readers install.
CHECK_WITH ?= process-improve[all]
CHECK_RUN   = uv run --with '$(CHECK_WITH)' --with pytest --with pytest-xdist

check-code:	## Execute every Python case in the book (all chapters in parallel)
	$(CHECK_RUN) pytest tests -n auto

check-code-chapter:	## One chapter, verbose: make check-code-chapter CHAPTER=least-squares-modelling
	$(CHECK_RUN) python tools/check_code_blocks.py --chapter $(CHAPTER) --strict-output -v

check-code-file:	## One RST file, run after the files that precede it in its chapter
	$(CHECK_RUN) python tools/check_code_blocks.py --file $(FILE) --strict-output -v

record-output:	## Record the printed numbers that no comment echoes: make record-output CHAPTER=process-monitoring
	$(CHECK_RUN) python tools/check_code_blocks.py --record $(if $(CHAPTER),--chapter $(CHAPTER),)

check-run-deps:	## Each Run in browser plan leaves its example as the whole chapter does
	$(CHECK_RUN) python tools/check_run_deps.py $(if $(CHAPTER),--chapter $(CHAPTER),)

check-browser:	## Click every Run in browser button in headless Chromium: needs make html, Playwright
	node tools/check_browser.mjs $(if $(CHAPTER),--chapter $(CHAPTER),)

.PHONY: check-interactive
check-interactive:	## Use every interactive tool in headless Chromium: needs make html, Playwright
	node tools/check_interactive.mjs

check-factorial-links:	## Each :factorial: link names an example factori.al publishes, linking back to its page
	uv run python tools/check_factorial_links.py $(if $(INDEX),--index $(INDEX),)

html:
	$(SPHINXBUILD) -b html $(ALLSPHINXOPTS) $(BUILDDIR)/html
	$(SPHINXBUILD) -b text $(ALLSPHINXOPTS) $(BUILDDIR)/text
	cp -R $(BUILDDIR)/text/* $(BUILDDIR)/html/_sources/
	# The pages that exist in other languages: _build/html/es/ and so on.
	uv run python tools/build_translations.py $(BUILDDIR)/html
	# With html_file_suffix="" Sphinx emits extensionless pages that
	# Pagefind's default **/*.html glob misses. --glob "**" indexes all
	# files; Pagefind skips non-HTML content automatically. Sphinx's own
	# searchindex.js remains the primary search.
	npx -y pagefind --site $(BUILDDIR)/html --glob "**"
	# index.html is the web server's directory index, so https://learnche.org/pid/
	# serves it. It is a copy of the contents page, not a redirect stub: the reader
	# sees the page at once, the relative links work unchanged because both files
	# sit in the same folder, and the canonical link still names /pid/contents.
	# The copy is made after Pagefind, so search does not index the page twice.
	cp $(BUILDDIR)/html/contents $(BUILDDIR)/html/index.html
	# The same for each language that has a contents page, for /pid/es/ and so on.
	for page in $(BUILDDIR)/html/*/contents; do [ ! -f "$$page" ] || cp "$$page" "$${page%contents}index.html"; done
	@echo
	@echo "Build finished. The HTML pages are in $(BUILDDIR)/html."

dirhtml:
	$(SPHINXBUILD) -b dirhtml $(ALLSPHINXOPTS) $(BUILDDIR)/dirhtml
	@echo
	@echo "Build finished. The HTML pages are in $(BUILDDIR)/dirhtml."

singlehtml:
	$(SPHINXBUILD) -b singlehtml $(ALLSPHINXOPTS) $(BUILDDIR)/singlehtml
	@echo
	@echo "Build finished. The HTML page is in $(BUILDDIR)/singlehtml."

pickle:
	$(SPHINXBUILD) -b pickle $(ALLSPHINXOPTS) $(BUILDDIR)/pickle
	@echo
	@echo "Build finished; now you can process the pickle files."

json:
	$(SPHINXBUILD) -b json $(ALLSPHINXOPTS) $(BUILDDIR)/json
	@echo
	@echo "Build finished; now you can process the JSON files."

htmlhelp:
	$(SPHINXBUILD) -b htmlhelp $(ALLSPHINXOPTS) $(BUILDDIR)/htmlhelp
	@echo
	@echo "Build finished; now you can run HTML Help Workshop with the" \
	      ".hhp project file in $(BUILDDIR)/htmlhelp."

epub:
	$(SPHINXBUILD) -b epub $(ALLSPHINXOPTS) $(BUILDDIR)/epub
	@echo
	@echo "Build finished. The epub file is in $(BUILDDIR)/epub."

latex:
	$(SPHINXBUILD) -b latex $(ALLSPHINXOPTS) $(BUILDDIR)/latex
	cp preface/*.jpg $(BUILDDIR)/latex
	@echo
	@echo "Build finished; the LaTeX files are in $(BUILDDIR)/latex."
	@echo "Run \`make' in that directory to run these through (pdf)latex" \
	      "(use \`make latexpdf' here to do that automatically)."

latexpdf:
	@command -v latexmk >/dev/null 2>&1 || { \
		echo "ERROR: latexmk not found."; \
		echo "Install it with:  sudo apt-get install texlive-full latexmk"; \
		echo "  (or on Fedora:  sudo dnf install texlive-scheme-full latexmk)"; \
		exit 1; \
	}
	$(SPHINXBUILD) -b latex $(ALLSPHINXOPTS) $(BUILDDIR)/latex
	cp preface/*.jpg $(BUILDDIR)/latex
	@echo "Running LaTeX files through pdflatex..."
	$(MAKE) -C $(BUILDDIR)/latex all-pdf
	@echo "pdflatex finished; the PDF files are in $(BUILDDIR)/latex."
	@if command -v xdg-open >/dev/null 2>&1; then \
		xdg-open $(BUILDDIR)/latex/PID.pdf; \
	elif command -v open >/dev/null 2>&1; then \
		open $(BUILDDIR)/latex/PID.pdf; \
	else \
		echo "PDF built at $(BUILDDIR)/latex/PID.pdf (no opener found)."; \
	fi

text:
	$(SPHINXBUILD) -b text $(ALLSPHINXOPTS) $(BUILDDIR)/text
	@echo
	@echo "Build finished. The text files are in $(BUILDDIR)/text."

gettext:
	$(SPHINXBUILD) -b gettext $(ALLSPHINXOPTS) $(BUILDDIR)/locale
	@echo
	@echo "Build finished. The message catalogs are in $(BUILDDIR)/locale."

linkcheck:
	$(SPHINXBUILD) -b linkcheck $(ALLRELAXEDOPTS) $(BUILDDIR)/linkcheck
	@echo
	@echo "Link check complete; look for any errors in the above output " \
	      "or in $(BUILDDIR)/linkcheck/output.txt."

serve:
	uvx python start_server.py
	#python -m http.server 8080 --directory _build/html/

pre-commit-install:	## Install the pre-commit git hook
	uvx pre-commit install

pre-commit-run:		## Run every pre-commit hook against the whole tree
	uvx pre-commit run --all-files
