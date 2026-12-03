import * as arrow from 'apache-arrow';


type BookRow = {
    id: arrow.Utf8;
    isbn13: arrow.Int64;
    bow: arrow.Utf8;
    embedding: arrow.FixedSizeList<arrow.Float32>
    updated_at: arrow.Float64;
}

export type { BookRow };
