"""Package the Skill from a Zerone source checkout for a GitHub release."""

import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / "skills" / "zerone-library"
EDITIONS = ("2.0", "2.0-lite")
STYLESHEETS = ("zerone-tokens.css", "zerone-typography.css")


def archive_skill(target):
    references = sorted((SKILL / "references").glob("*.md"))
    if not references:
        raise ValueError("No Skill references found")

    files = {f"{SKILL.name}/LICENSE": ROOT / "LICENSE"}
    files.update({f"{SKILL.name}/{path.relative_to(SKILL).as_posix()}": path
                  for path in sorted(SKILL.rglob("*")) if path.is_file()})
    if f"{SKILL.name}/SKILL.md" not in files:
        raise ValueError("Missing SKILL.md")
    for edition in EDITIONS:
        for filename in STYLESHEETS:
            files[f"{SKILL.name}/assets/{edition}/{filename}"] = ROOT / "editions" / edition / filename

    contents = {name: path.read_bytes() for name, path in files.items()}
    if not all(contents.values()):
        raise ValueError("Skill bundle contains an empty source file")

    target.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(target, "w", compression=ZIP_DEFLATED) as archive:
        for name, data in contents.items():
            archive.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)

    with ZipFile(target) as archive:
        if set(archive.namelist()) != contents.keys() or any(
            archive.read(name) != data for name, data in contents.items()
        ):
            raise ValueError("Skill bundle does not match the source files")
    print(f"Verified {len(contents)} skill bundle files in {target}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    archive_skill(parser.parse_args().output)
