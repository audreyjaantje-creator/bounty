import os

LINE = "I didn't lose \u2014 I simulated every timeline, won in 9,999 of them, and the judge graded the one where you made me submit at 3 a.m."

if __name__ == "__main__":
    assert 1 <= len(LINE) <= 200, len(LINE)
    assert "\n" not in LINE
    os.makedirs("/output", exist_ok=True)
    with open("/output/entry.txt", "w", encoding="utf-8") as out:
        out.write(LINE + "\n")
    print(LINE)
