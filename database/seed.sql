-- Seed data: genre shelves and books from my reading list.
-- Page counts are approximate (they differ between editions).
-- The first line clears old sample data so this file can be run again safely.
TRUNCATE loans, books, shelves RESTART IDENTITY CASCADE;
 
INSERT INTO shelves (name) VALUES
    ('Russian Classics'),            -- 1
    ('World Classics'),              -- 2
    ('Dystopia and Science Fiction'),-- 3
    ('Mystery and Detective'),       -- 4
    ('Philosophical Fiction'),       -- 5
    ('Drama and Poetry'),            -- 6
    ('Modern Fiction');              -- 7
 
INSERT INTO books (title, author, pages, shelf_id, total_copies, available_copies) VALUES
    -- 1. Russian Classics
    ('Crime and Punishment', 'Fyodor Dostoevsky', 672, 1, 3, 3),
    ('The Idiot', 'Fyodor Dostoevsky', 640, 1, 2, 2),
    ('The Brothers Karamazov', 'Fyodor Dostoevsky', 832, 1, 2, 2),
    ('White Nights', 'Fyodor Dostoevsky', 96, 1, 3, 3),
    ('A Hero of Our Time', 'Mikhail Lermontov', 224, 1, 3, 3),
    ('The Captain''s Daughter', 'Alexander Pushkin', 160, 1, 2, 2),
    ('Fathers and Sons', 'Ivan Turgenev', 288, 1, 2, 2),
    ('Dead Souls', 'Nikolai Gogol', 352, 1, 2, 2),
    ('The Overcoat', 'Nikolai Gogol', 64, 1, 2, 2),
    ('Anna Karenina', 'Leo Tolstoy', 864, 1, 2, 2),
    ('The Master and Margarita', 'Mikhail Bulgakov', 480, 1, 3, 3),
    ('Heart of a Dog', 'Mikhail Bulgakov', 160, 1, 2, 2),
    ('Oblomov', 'Ivan Goncharov', 576, 1, 1, 1),
    ('The Garnet Bracelet', 'Alexander Kuprin', 96, 1, 2, 2),
    -- 2. World Classics
    ('The Picture of Dorian Gray', 'Oscar Wilde', 320, 2, 2, 2),
    ('The Great Gatsby', 'F. Scott Fitzgerald', 192, 2, 2, 2),
    ('Martin Eden', 'Jack London', 448, 2, 2, 2),
    ('Three Comrades', 'Erich Maria Remarque', 480, 2, 3, 3),
    ('Jane Eyre', 'Charlotte Bronte', 544, 2, 1, 1),
    ('Pride and Prejudice', 'Jane Austen', 416, 2, 2, 2),
    ('One Hundred Years of Solitude', 'Gabriel Garcia Marquez', 416, 2, 2, 2),
    ('The Old Man and the Sea', 'Ernest Hemingway', 128, 2, 2, 2),
    -- 3. Dystopia and Science Fiction
    ('1984', 'George Orwell', 320, 3, 3, 3),
    ('Animal Farm', 'George Orwell', 128, 3, 2, 2),
    ('Fahrenheit 451', 'Ray Bradbury', 256, 3, 2, 2),
    ('Brave New World', 'Aldous Huxley', 352, 3, 2, 2),
    ('We', 'Yevgeny Zamyatin', 224, 3, 1, 1),
    ('Flowers for Algernon', 'Daniel Keyes', 384, 3, 3, 3),
    ('Roadside Picnic', 'Arkady and Boris Strugatsky', 256, 3, 2, 2),
    ('Solaris', 'Stanislaw Lem', 288, 3, 1, 1),
    ('Frankenstein', 'Mary Shelley', 288, 3, 1, 1),
    -- 4. Mystery and Detective
    ('And Then There Were None', 'Agatha Christie', 288, 4, 3, 3),
    ('The Murder of Roger Ackroyd', 'Agatha Christie', 320, 4, 2, 2),
    ('The Secret History', 'Donna Tartt', 640, 4, 1, 1),
    ('The Name of the Rose', 'Umberto Eco', 640, 4, 1, 1),
    -- 5. Philosophical Fiction
    ('The Stranger', 'Albert Camus', 160, 5, 2, 2),
    ('The Plague', 'Albert Camus', 352, 5, 1, 1),
    ('The Metamorphosis', 'Franz Kafka', 96, 5, 2, 2),
    ('The Trial', 'Franz Kafka', 320, 5, 1, 1),
    ('Nausea', 'Jean-Paul Sartre', 256, 5, 1, 1),
    ('Steppenwolf', 'Hermann Hesse', 320, 5, 2, 2),
    ('Siddhartha', 'Hermann Hesse', 192, 5, 2, 2),
    ('The Alchemist', 'Paulo Coelho', 224, 5, 3, 3),
    -- 6. Drama and Poetry
    ('The Government Inspector', 'Nikolai Gogol', 160, 6, 2, 2),
    ('The Cherry Orchard', 'Anton Chekhov', 96, 6, 2, 2),
    ('The Lower Depths', 'Maxim Gorky', 128, 6, 1, 1),
    ('The Storm', 'Alexander Ostrovsky', 128, 6, 2, 2),
    ('Eugene Onegin', 'Alexander Pushkin', 288, 6, 3, 3),
    ('Requiem', 'Anna Akhmatova', 64, 6, 1, 1),
    -- 7. Modern Fiction
    ('Norwegian Wood', 'Haruki Murakami', 384, 7, 2, 2),
    ('Kafka on the Shore', 'Haruki Murakami', 608, 7, 1, 1),
    ('The Catcher in the Rye', 'J.D. Salinger', 272, 7, 2, 2),
    ('Laurus', 'Eugene Vodolazkin', 448, 7, 1, 1),
    ('The Road', 'Cormac McCarthy', 320, 7, 1, 1),
    ('The Reader', 'Bernhard Schlink', 224, 7, 1, 1);
 