export function Portrait({ view, reviewer = false }: { view: number, reviewer?: boolean }) {
  switch (view) {
    case 0: return <>
      <path d="M61 134L29 131Q37 111 35 80C32 1 163 -6 164 78Q164 114 173 130L139 134"/>
      <path d="M50 73Q49 48 82 41L78 59Q105 52 116 35Q122 53 151 64C163 182 42 177 50 73Z"/>
      <path d="M45 51l16 -16M54 55l14 -14"/>
      <g className="designer-features">
        <path strokeWidth="5.6" d="M49 76Q69 72 94 77C99 118 44 120 49 76ZM106 77Q131 73 152 76C156 118 101 117 106 77ZM94 85q6 -4 12 0"/>
        <path d="M100 91l-3 12h6M90 118q10 8 20 -1"/>
        <path strokeWidth="7" d="M75 89v1M125 89v1"/>
      </g>
    </>
    case 1: return <>
      <path d="M53 85C25 66 19 125 55 115C82 182 175 156 156 73L149 52M39 95q7 -3 8 7"/>
      <path d="M40 80C25 26 81 1 130 32M40 71l-18 9 1 8 20 -5M53 32Q50 20 64 14L73 21M42 72C78 46 104 15 156 39Q198 57 164 53C119 45 91 66 65 71L55 65M86 65l8 6M99 59l11 7"/>
      <circle cx="56" cy="52" r="6"/>
      <g className="designer-features">
        <path strokeWidth="5" d="M52 85l22 -2M117 85q8 -5 16 -1M74 87C74 57 117 55 117 86C117 118 73 115 74 87ZM133 83C132 55 170 53 170 84C171 112 133 111 133 83Z"/>
        <path d="M123 76l6 23M104 123l5 -9M113 123l4 -10M122 123l2 -10M131 123v-9M141 122l-3 -8"/>
        <path strokeWidth="7" d="M103 85v1M143 83v1"/>
      </g>
    </>
    case 2: return <>
      <path d="M60 57C16 71 9 15 42 16C63 13 74 30 66 42M36 43q-9 -12 4 -17"/>
      <path d="M74 115C11 68 78 1 130 40Q150 50 150 85L161 101L148 104Q141 161 87 133L76 120M64 92Q95 84 112 47Q126 62 147 65"/>
      <path d="M91 98C76 74 55 112 85 116M147 117q-7 5 -14 0"/>
      <ellipse cx="75" cy="126" rx="8" ry="12" fill="var(--page)"/>
      <g className="designer-features">
        <path strokeWidth="5.5" d="M86 92L127 82M127 82C126 53 166 58 164 84C163 112 126 110 127 82Z"/>
        <path strokeWidth="7" d="M143 83h1"/>
      </g>
    </>
    case 3: return <>
      <path d="M148 56Q163 68 155 89L161 104L151 106Q146 144 103 137L88 134"/>
      <path d="M147 78l21 -4Q171 99 156 99" strokeWidth="5.5"/>
      <path d="M124 113L109 130L103 121L82 136L77 124Q23 114 38 69L26 63L46 54L37 38L65 39L63 23L85 33Q124 10 151 54L129 62L136 91"/>
      <path fill="var(--page)" d="M81 32C108 5 147 37 138 80L127 80C133 40 108 19 81 32Z"/>
      <path fill="var(--page)" d="M118 77C150 66 156 115 131 119C107 122 103 84 118 77Z"/>
      <path d="M126 77Q111 100 135 118"/>
    </>
    case 4: return <>
      <path d="M51 87C31 78 32 105 54 105M149 85C169 74 170 105 147 106M99 135C28 137 25 21 99 22C173 19 174 134 99 135ZM66 59Q69 85 94 93M135 56Q128 84 105 93"/>
      <g className="designer-features">
        <path fill="var(--page)" d="M99 96C132 105 100 142 139 147Q71 179 94 98Z"/>
        <path fill="var(--page)" d="M97 94Q58 63 72 107Q78 115 97 101Q136 120 126 80Q119 76 97 94Z"/>
        <circle fill="var(--page)" cx="98" cy="97" r="7"/>
      </g>
    </>
    case 5: return <>
      <path d="M50 71Q38 95 46 117Q51 135 90 137M43 81L32 80Q28 107 44 103" strokeWidth="5"/>
      <path d="M46 76Q43 92 57 91C39 108 65 122 73 110Q64 134 86 129Q103 151 117 129Q142 144 143 120Q166 120 155 100Q173 93 158 80"/>
      {reviewer ? <>
        <path d="M89 23Q90 11 103 15Q110 16 110 24"/>
        <path fill="var(--page)" d="M47 62Q20 63 15 72Q14 78 46 77L64 65Z"/>
        <path fill="var(--page)" d="M41 75C42 1 166 1 159 85Q104 67 41 75Z"/>
        <path d="M100 22Q79 35 78 72M105 73Q109 51 126 58Q134 61 134 78"/>
      </> : <path d="M44 57C54 5 153 6 158 69M40 55Q91 49 163 70L160 88Q99 70 36 74ZM54 71l1 -8M67 72l1 -8M81 73l1 -8M138 83l2 -8M149 85l2 -8"/>}
    </>
    case 6: return <>
      <path d="M52 56Q44 72 48 89L35 103L49 105Q47 149 92 141L119 123M49 116l14 1M71 130l3 -5M82 132l3 -6M94 129l2 -5"/>
      <path d="M53 59Q13 36 64 29Q115 7 144 47Q167 84 134 116L121 108Q131 82 108 90L104 97L95 93L92 59Q73 67 53 59Z"/>
      {!reviewer && <path fill="var(--page)" d="M103 83L164 42L170 51L109 90L94 91ZM151 51l5 8"/>}
      <g className="designer-features">
        {reviewer ? <path d="M51 71Q59 67 67 72"/> :
          <path strokeWidth="6" d="M106 91L74 80M75 72L32 69L36 96Q67 108 74 87Z"/>}
        <path strokeWidth="7" d="M56 84v1"/>
      </g>
    </>
    default: return <>
      <path d="M51 65Q40 96 35 137L70 136M48 78C42 8 154 1 159 73Q158 108 172 136L121 138"/>
      <path d="M48 72Q81 69 98 44Q108 69 137 85C156 69 161 109 138 108C125 166 27 154 48 72ZM106 24Q141 34 144 79L135 83Q132 42 92 24"/>
      <g className="designer-features">
        <path strokeWidth="5.4" d="M137 85L121 88M79 88Q73 82 66 87M120 88C121 59 79 64 79 90C79 118 121 118 120 88ZM66 88C66 65 31 64 32 88C32 114 64 114 66 88Z"/>
        <path strokeWidth="7" d="M94 90v1M52 88v1"/>
        <path d="M74 93l-5 12h6M77 119q9 7 17 -1M102 117h.2M110 113h.2M115 119h.2M56 114h.2M63 119h.2"/>
      </g>
    </>
  }
}
