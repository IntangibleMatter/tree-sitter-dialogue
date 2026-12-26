// a lot of code inspired by
// https://github.com/yuna0x0/tree-sitter-yarn-spinner/blob/f944eef546a6f588986ee8473b1dec0c4563b656/src/scanner.c,
// before the repo got AI'd

#include "tree_sitter/alloc.h"
#include "tree_sitter/array.h"
#include "tree_sitter/parser.h"
#include <stdint.h>

enum TokenType {
    INDENT,
    DEDENT,
    ERROR_RECOVERY_MODE,
};

typedef struct {
    Array(uint16_t) indents;
    uint16_t last_indent;
} Scanner;

static void advance(TSLexer *lexer) {
    lexer->advance(lexer, false);
}

static void skip(TSLexer *lexer) {
    lexer->advance(lexer, true);
}

static bool is_whitespace(int32_t c) {
    return c == ' ' || c == '\t';
}

static bool is_newline(int32_t c) {
    return c == '\n' || c == '\r';
}

static bool scan_indent_dedent(Scanner *scanner, TSLexer *lexer, const bool *valid_symbols) {
    // Only handle indentation when specifically requested and be very conservative
    if (!valid_symbols[INDENT] && !valid_symbols[DEDENT]) {
        return false;
    }

    // skip whitespace at beginning of the line
    while (is_whitespace(lexer->lookahead)) {
        skip(lexer);
    }

    if (is_newline(lexer->lookahead) || lexer->eof(lexer)) {
        return false;
    }

    uint32_t current_indent = lexer->get_column(lexer);

    // TODO: figure out what the "line contains indent tracking token" thing means
    if (valid_symbols[INDENT] && current_indent > scanner->last_indent && current_indent > 0) {
        array_push(&scanner->indents, current_indent);
        scanner->last_indent = current_indent;
        lexer->result_symbol = INDENT;
        return true;
    }

    // only emit dedent when we have pending indents and significant decrease
    if (valid_symbols[DEDENT] && scanner->indents.size > 0 && current_indent < *array_back(&scanner->indents)) {
        array_pop(&scanner->indents);
        scanner->last_indent = current_indent;
        lexer->result_symbol = DEDENT;
        return true;
    }

    return false;
}

bool tree_sitter_dialogue_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
    Scanner *scanner = (Scanner *)payload;

    if (valid_symbols[ERROR_RECOVERY_MODE]) {
        lexer->result_symbol = ERROR_RECOVERY_MODE;
        return false;
    }

    if (scan_indent_dedent(scanner, lexer, valid_symbols)) {
        return true;
    }

    return false;
}

unsigned tree_sitter_dialogue_external_scanner_serialize(void *payload, char *buffer) {
    Scanner *scanner = (Scanner *)payload;
    size_t size = 0;

    buffer[size++] = (char)(scanner->last_indent & 0xFF);
    buffer[size++] = (char)((scanner->last_indent >> 8) & 0xFF);

    uint32_t iter = 1;

    for (; iter < scanner->indents.size && size < TREE_SITTER_SERIALIZATION_BUFFER_SIZE; ++iter) {
        uint16_t indent_value = *array_get(&scanner->indents, iter);
        buffer[size++] = (char)(indent_value & 0xFF);
        buffer[size++] = (char)((indent_value >> 8) & 0xFF);
    }

    return size;
}

void tree_sitter_dialogue_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
    Scanner *scanner = (Scanner *)payload;

    array_delete(&scanner->indents);
    array_push(&scanner->indents, 0);

    if (length > 0) {
        size_t size = 0;
        scanner->last_indent = (uint16_t)((unsigned char)buffer[size] | ((unsigned char)buffer[size + 1] << 8));
        size += 2;

        for (; size + 1 < length; size += 2) {
            uint16_t indent_value = (unsigned char)buffer[size] | ((unsigned char)buffer[size + 1] << 8);
            array_push(&scanner->indents, indent_value);
        }
    }
}

void *tree_sitter_dialogue_external_scanner_create() {
    Scanner *scanner = ts_calloc(1, sizeof(Scanner));

    array_init(&scanner->indents);

    return scanner;
}

void tree_sitter_dialogue_external_scanner_destroy(void *payload) {
    Scanner *scanner = (Scanner *)payload;
    array_delete(&scanner->indents);
    free(scanner);
}
