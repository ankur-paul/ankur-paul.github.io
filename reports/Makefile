# Build the day reports. `make day1` builds day1.tex and copies the PDF to
# ../pdfs/Day1.pdf (the site picks it up from there). `make days` builds every
# dayN.tex present. `make sample` leaves its PDF in build/. `make final` builds the
# training report final.tex (chapters in final/) and copies it to ../pdfs/FinalReport.pdf.

LATEXMK = latexmk -pdf -interaction=nonstopmode -halt-on-error -outdir=build
DAYS = $(foreach n,1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20,day$(n))

.PHONY: sample days final $(DAYS) clean

sample:
	$(LATEXMK) sample.tex

days: $(basename $(sort $(wildcard day*.tex)))

$(DAYS):
	$(LATEXMK) $@.tex
	cp build/$@.pdf ../pdfs/D$(subst d,,$@).pdf

final:
	$(LATEXMK) final.tex
	cp build/final.pdf ../pdfs/FinalReport.pdf

clean:
	rm -rf build
