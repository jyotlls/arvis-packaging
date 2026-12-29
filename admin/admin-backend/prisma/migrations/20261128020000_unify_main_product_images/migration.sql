UPDATE `products`
SET `mainImages` = JSON_ARRAY_INSERT(`mainImages`, '$[0]', `coverImage`)
WHERE `coverImage` <> ''
  AND NOT (JSON_UNQUOTE(JSON_EXTRACT(`mainImages`, '$[0]')) <=> `coverImage`);
