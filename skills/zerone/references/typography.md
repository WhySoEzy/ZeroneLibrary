# Typography

Use the typography stylesheet for exact classes when the installed edition includes it. Otherwise use the declared font tokens. Choose Web or App roles for the matching layout, and use component type roles within components. Keep semantic heading levels independent of visual styles.

## Display styles

Display 1 uses 80px font size and 88px line height. Display 2 uses 72px and 80px. Display 3 uses 64px and 72px. All three provide Regular, Medium, Semibold, and Bold variants with zero letter spacing.

Use `.text-display-3` or the corresponding weight variant to keep the former Display 2 sizing of 64px with 72px line height.

## Customize the font family

In the Figma Typography collection for both editions, `Font/family` is set to Inter. `Font/type/display`, `Font/type/heading`, and `Font/type/body` each point directly to `Font/family`. The CSS preserves that binding, so setting `--font-family` also changes each role that still follows the shared family.

Load your font files and the weights you use through the app's font loader or `@font-face`. Add your overrides in app CSS loaded after Zerone. For example, set a shared family and override only the Heading role:

```css
:root {
  --font-family: "Geist";
  --font-type-heading: "Poppins";
}
```

In this example, styles using `--font-type-heading` use Poppins. Display and Body still use Geist. Use `--font-type-display` for Display styles or `--font-type-body` for body text and component styles that use the Body role. A component can also read `--font-family` directly, so check the affected selector before changing a role across components.

Review the Web and App type scales and affected components after changing a font. The family override preserves the size and line-height tokens, while different font metrics can change wrapping, truncation, and vertical fit.

## 2.0

### Typography

| Variable | Value |
| --- | --- |
| `Font/family` | Inter |
| `Font/type/display` | `Font/family` (Inter) |
| `Font/type/heading` | `Font/family` (Inter) |
| `Font/type/body` | `Font/family` (Inter) |
| `Font/size/web/body/sm` | `Number/12px` (12) |
| `Font/size/web/body/md` | `Number/14px` (14) |
| `Font/size/web/body/lg` | `Number/16px` (16) |
| `Font/size/web/body/xl` | `Number/18px` (18) |
| `Font/size/web/heading/h5` | `Number/20px` (20) |
| `Font/size/web/heading/h4` | `Number/24px` (24) |
| `Font/size/web/heading/h3` | `Number/32px` (32) |
| `Font/size/web/heading/h2` | `Number/40px` (40) |
| `Font/size/web/heading/h1` | `Number/48px` (48) |
| `Font/size/web/display/d2` | `Number/72px` (72) |
| `Font/size/web/display/d3` | `Number/64px` (64) |
| `Font/size/web/display/d1` | `Number/80px` (80) |
| `Font/size/web/component/button/sm` | `Number/14px` (14) |
| `Font/size/web/component/button/base` | `Number/16px` (16) |
| `Font/size/web/component/input/sm` | `Number/14px` (14) |
| `Font/size/web/component/input/base` | `Number/16px` (16) |
| `Font/size/app/body/xs` | `Number/10px` (10) |
| `Font/size/app/body/sm` | `Number/12px` (12) |
| `Font/size/app/body/md` | `Number/14px` (14) |
| `Font/size/app/body/lg` | `Number/16px` (16) |
| `Font/size/app/body/xl` | `Number/18px` (18) |
| `Font/size/app/heading/h4` | `Number/20px` (20) |
| `Font/size/app/heading/h3` | `Number/24px` (24) |
| `Font/size/app/heading/h2` | `Number/28px` (28) |
| `Font/size/app/heading/h1` | `Number/32px` (32) |
| `Font/size/app/component/button/sm` | `Number/12px` (12) |
| `Font/size/app/component/button/base` | `Number/14px` (14) |
| `Font/size/app/component/input/sm` | `Number/12px` (12) |
| `Font/size/app/component/input/base` | `Number/14px` (14) |
| `Font/line height/web/body/body-sm` | `Number/16px` (16) |
| `Font/line height/web/body/body-md` | `Number/20px` (20) |
| `Font/line height/web/body/body-lg` | `Number/24px` (24) |
| `Font/line height/web/body/body-xl` | `Number/26px` (26) |
| `Font/line height/web/heading/h5` | `Number/28px` (28) |
| `Font/line height/web/heading/h4` | `Number/32px` (32) |
| `Font/line height/web/heading/h3` | `Number/40px` (40) |
| `Font/line height/web/heading/h2` | `Number/48px` (48) |
| `Font/line height/web/heading/h1` | `Number/56px` (56) |
| `Font/line height/web/display/d1` | `Number/88px` (88) |
| `Font/line height/web/display/d2` | `Number/80px` (80) |
| `Font/line height/web/display/d3` | `Number/72px` (72) |
| `Font/line height/web/component/input` | `Number/24px` (24) |
| `Font/line height/web/component/button` | `Number/24px` (24) |
| `Font/line height/app/body/body-xs` | `Number/14px` (14) |
| `Font/line height/app/body/body-sm` | `Number/16px` (16) |
| `Font/line height/app/body/body-md` | `Number/20px` (20) |
| `Font/line height/app/body/body-lg` | `Number/24px` (24) |
| `Font/line height/app/body/body-xl` | `Number/26px` (26) |
| `Font/line height/app/heading/h4` | `Number/28px` (28) |
| `Font/line height/app/heading/h3` | `Number/32px` (32) |
| `Font/line height/app/heading/h2` | `Number/36px` (36) |
| `Font/line height/app/heading/h1` | `Number/40px` (40) |
| `Font/line height/app/component/input` | `Number/24px` (24) |
| `Font/line height/app/component/button` | `Number/24px` (24) |
| `Font/letter spacing/web/display` | 0 |
| `Font/letter spacing/web/heading` | 0 |
| `Font/letter spacing/web/body` | 0 |
| `Font/letter spacing/app/heading` | 0 |
| `Font/letter spacing/app/body` | 0 |
| `Font/weight/regular` | 400 |
| `Font/weight/medium` | 500 |
| `Font/weight/semibold` | 600 |
| `Font/weight/bold` | 700 |

## 2.0 Lite

### Typography

| Variable | Value |
| --- | --- |
| `Font/family` | Inter |
| `Font/type/display` | `Font/family` (Inter) |
| `Font/type/heading` | `Font/family` (Inter) |
| `Font/type/body` | `Font/family` (Inter) |
| `Font/size/web/body/sm` | `Number/12px` (12) |
| `Font/size/web/body/md` | `Number/14px` (14) |
| `Font/size/web/body/lg` | `Number/16px` (16) |
| `Font/size/web/body/xl` | `Number/18px` (18) |
| `Font/size/web/heading/h5` | `Number/20px` (20) |
| `Font/size/web/heading/h4` | `Number/24px` (24) |
| `Font/size/web/heading/h3` | `Number/32px` (32) |
| `Font/size/web/heading/h2` | `Number/40px` (40) |
| `Font/size/web/heading/h1` | `Number/48px` (48) |
| `Font/size/web/display/d2` | `Number/72px` (72) |
| `Font/size/web/display/d3` | `Number/64px` (64) |
| `Font/size/web/display/d1` | `Number/80px` (80) |
| `Font/size/web/component/button/sm` | `Number/14px` (14) |
| `Font/size/web/component/button/base` | `Number/16px` (16) |
| `Font/size/web/component/input/sm` | `Number/14px` (14) |
| `Font/size/web/component/input/base` | `Number/16px` (16) |
| `Font/size/app/body/xs` | `Number/10px` (10) |
| `Font/size/app/body/sm` | `Number/12px` (12) |
| `Font/size/app/body/md` | `Number/14px` (14) |
| `Font/size/app/body/lg` | `Number/16px` (16) |
| `Font/size/app/body/xl` | `Number/18px` (18) |
| `Font/size/app/heading/h4` | `Number/20px` (20) |
| `Font/size/app/heading/h3` | `Number/24px` (24) |
| `Font/size/app/heading/h2` | `Number/28px` (28) |
| `Font/size/app/heading/h1` | `Number/32px` (32) |
| `Font/size/app/component/button/sm` | `Number/12px` (12) |
| `Font/size/app/component/button/base` | `Number/14px` (14) |
| `Font/size/app/component/input/sm` | `Number/12px` (12) |
| `Font/size/app/component/input/base` | `Number/14px` (14) |
| `Font/line height/web/body/body-sm` | `Number/16px` (16) |
| `Font/line height/web/body/body-md` | `Number/20px` (20) |
| `Font/line height/web/body/body-lg` | `Number/24px` (24) |
| `Font/line height/web/body/body-xl` | `Number/26px` (26) |
| `Font/line height/web/heading/h5` | `Number/28px` (28) |
| `Font/line height/web/heading/h4` | `Number/32px` (32) |
| `Font/line height/web/heading/h3` | `Number/40px` (40) |
| `Font/line height/web/heading/h2` | `Number/48px` (48) |
| `Font/line height/web/heading/h1` | `Number/56px` (56) |
| `Font/line height/web/display/d2` | `Number/80px` (80) |
| `Font/line height/web/display/d3` | `Number/72px` (72) |
| `Font/line height/web/display/d1` | `Number/88px` (88) |
| `Font/line height/web/component/input` | `Number/24px` (24) |
| `Font/line height/web/component/button` | `Number/24px` (24) |
| `Font/line height/app/body/body-xs` | `Number/14px` (14) |
| `Font/line height/app/body/body-sm` | `Number/16px` (16) |
| `Font/line height/app/body/body-md` | `Number/20px` (20) |
| `Font/line height/app/body/body-lg` | `Number/24px` (24) |
| `Font/line height/app/body/body-xl` | `Number/26px` (26) |
| `Font/line height/app/heading/h4` | `Number/28px` (28) |
| `Font/line height/app/heading/h3` | `Number/32px` (32) |
| `Font/line height/app/heading/h2` | `Number/36px` (36) |
| `Font/line height/app/heading/h1` | `Number/40px` (40) |
| `Font/line height/app/component/input` | `Number/24px` (24) |
| `Font/line height/app/component/button` | `Number/24px` (24) |
| `Font/letter spacing/web/display` | 0 |
| `Font/letter spacing/web/heading` | 0 |
| `Font/letter spacing/web/body` | 0 |
| `Font/letter spacing/app/heading` | 0 |
| `Font/letter spacing/app/body` | 0 |
| `Font/weight/regular` | 400 |
| `Font/weight/medium` | 500 |
| `Font/weight/semibold` | 600 |
| `Font/weight/bold` | 700 |
