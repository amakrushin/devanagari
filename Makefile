PORT ?= 8000

.PHONY: serve
serve:
	python -m http.server $(PORT) --bind 127.0.0.1
