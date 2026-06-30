# Build the weekly reports. `make week1` builds week1.tex and copies the PDF
# to ../pdfs/Week1.pdf (the site picks it up from there). `make sample`
# leaves its PDF in build/.

LATEXMK = latexmk -pdf -interaction=nonstopmode -halt-on-error -outdir=build
WEEKS = week1 week2 week3 week4

.PHONY: sample $(WEEKS) clean

sample:
	$(LATEXMK) sample.tex

$(WEEKS):
	$(LATEXMK) $@.tex
	cp build/$@.pdf ../pdfs/W$(subst w,,$@).pdf

clean:
	rm -rf build
