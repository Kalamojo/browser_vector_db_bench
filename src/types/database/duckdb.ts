import * as arrow from 'apache-arrow';


type DocumentRow = {
    id: arrow.Utf8;
    bow: arrow.Utf8;
    embedding: arrow.FixedSizeList<arrow.Float32>
    updated_at: arrow.Float64;
}

export type { DocumentRow };
