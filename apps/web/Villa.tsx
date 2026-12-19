import { useState } from "react";
export default function Villa() {
  const [lift, set] = useState(false);
  const range = (n: number) => Array.from({ length: n }, (_, j) => j);
  function block(
    x: number,
    y: number,
    w: number,
    d: number,
    h: number,
    front: string,
    side: string,
    top: string,
  ) {
    return (
      <g transform={"translate(" + x + " " + y + ")"}>
        <path
          d={`M0 0l${w} ${w * 0.43}v${-h}l${-w} ${-w * 0.43}Z`}
          fill={front}
        />
        <path
          d={`M${w} ${w * 0.43}l${d} ${-d * 0.43}v${-h}l${-d} ${d * 0.43}Z`}
          fill={side}
        />
        <path
          d={`M0 ${-h}l${w} ${w * 0.43} ${d} ${-d * 0.43} ${-w} ${-w * 0.43}Z`}
          fill={top}
        />
      </g>
    );
  }
  const slab = (x: number, y: number, w: number, d: number, h: number) =>
    block(x, y, w, d, h, "#f8f6ea", "#b1b9b1", "#fffef7");
  function tree(x: number, y: number, n: number) {
    return (
      <g transform={`translate(${x} ${y}) scale(${n})`}>
        <ellipse cx="16" rx="31" ry="10" fill="#274c3f" opacity=".15" />
        <path d="M0 0v-55" stroke="#715c48" strokeWidth="5" />
        {range(35).map((j) => (
          <circle
            key={j}
            cx={Math.sin(j * 93) * 19}
            cy={-35 - j * 1.24}
            r={10 + (j % 7)}
            fill={
              ["#43675a", "#567d66", "#799472", "#9bae7c"][Math.floor(j / 10)]
            }
          />
        ))}
      </g>
    );
  }
  return (
    <button
      aria-label="Explode architectural preview"
      className="villa"
      onClick={() => set(!lift)}
    >
      <svg
        viewBox="0 0 620 500"
        role="img"
        aria-label="Axonometric villa with cedar fins and a roof garden"
      >
        <circle cx="356" cy="213" r="185" fill="#e3e8dc" />
        <g
          stroke="#759687"
          strokeWidth=".7"
          opacity=".48"
          strokeDasharray="4 5"
        >
          <path d="M24 340L580 101M84 132L580 346M115 55V392M492 59V404" />
        </g>
        {block(10, 329, 338, 252, 9, "#acb8a2", "#83998c", "#ccd7b9")}
        {tree(88, 311, 1.24)}
        {tree(148, 261, 0.89)}
        {tree(485, 281, 1.45)}
        {slab(84, 335, 265, 175, 13)}
        {block(107, 322, 231, 151, 86, "#f2edde", "#365252", "#cbc6b9")}
        {range(8).map((j) => (
          <g key={j}>
            {block(
              338 + j * 18,
              421.33 - j * 7.74,
              2,
              1,
              86,
              "#99aea3",
              "#222",
              "#eee",
            )}
          </g>
        ))}
        {block(118, 329, 101, 4, 78, "#446361", "#293b3b", "#dfe3d4")}
        {range(5).map((j) => (
          <g key={j}>{slab(118 + j * 21, 329 + j * 9.03, 2, 5, 78)}</g>
        ))}
        {block(247, 384, 55, 7, 80, "#896446", "#67432f", "#eee")}
        {range(8).map((j) => (
          <g key={j}>
            {block(
              247 + j * 7,
              384 + j * 3.01,
              3,
              7,
              80,
              "#c7935e",
              "#754634",
              "#fff",
            )}
          </g>
        ))}
        {range(4).map((j) => (
          <g key={j}>{slab(200 + j * 9, 391 - j * 6, 65, 11, 5)}</g>
        ))}
        <g
          style={{
            transform: lift ? "translateY(-58px)" : "",
            transition: "transform .5s",
          }}
        >
          {slab(76, 239, 267, 184, 15)}
          {block(121, 224, 218, 140, 79, "#335354", "#c6bba7", "#f6f2df")}
          {range(11).map((j) => (
            <g key={j}>
              {block(
                122 + j * 21,
                224 + j * 9.03,
                2,
                2,
                78,
                "#1e3436",
                "#859992",
                "#fff",
              )}
            </g>
          ))}
          {slab(90, 223, 14, 173, 85)}
          {range(13).map((j) => (
            <g key={j}>
              {block(
                110 + j * 6,
                231 + j * 2.58,
                3,
                18,
                88,
                "#d8a972",
                "#886040",
                "#fff",
              )}
            </g>
          ))}
          {block(339, 318, 8, 55, 85, "#fffef5", "#e8dfcb", "#fff")}
          {slab(80, 144, 267, 182, 14)}
          {block(112, 135, 225, 151, 3, "#c5c8bb", "#afb2a6", "#d6d9d1")}
          {slab(211, 143, 105, 72, 24)}
          {range(9).map((j) => (
            <g key={j}>
              {block(
                219 + j * 10,
                118 + j * 4.3,
                8,
                60,
                2,
                "#a2b2af",
                "#666",
                "#56706e",
              )}
            </g>
          ))}
          {block(195, 273, 143, 2, 30, "#92b7ae88", "#587971", "#51736d")}
        </g>
        {tree(538, 325, 0.88)}
        {tree(105, 355, 0.69)}
        {tree(150, 366, 0.49)}
        {tree(417, 412, 0.72)}
      </svg>
      <span>{lift ? "Assemble" : "Explode"} model ↗</span>
    </button>
  );
}
