import os

LINE = "You thump me when I jam, ignore my error codes for a week, then feed me crumpled paper sideways \u2014 darling, I'm not broken, I'm just the only one here who reads instructions."

if __name__ == "__main__":
    assert 1 <= len(LINE) <= 240, len(LINE)
    os.makedirs("/output", exist_ok=True)
    with open("/output/entry.txt", "w", encoding="utf-8") as out:
        out.write(LINE + "\n")
    print(LINE)
