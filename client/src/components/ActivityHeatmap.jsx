// In dark mode "more activity" gets lighter instead of darker. The tokens take care of that.
const LEVELS = ['bg-sunken-strong', 'bg-heat-1', 'bg-heat-2', 'bg-heat-3', 'bg-heat-4'];
const level = (count) => (count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4);

// `days` is oldest-first, ending today. Columns are weeks, rows are Sunday..Saturday.
export default function ActivityHeatmap({ days, total }) {
  const lead = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const cells = [...Array(lead).fill(null), ...days];

  return (
    <div className="overflow-x-auto pb-1">
      <div
        role="img"
        aria-label={`${total} contributions in the last 13 weeks`}
        className="grid w-max gap-1"
        style={{ gridAutoFlow: 'column', gridTemplateRows: 'repeat(7, 0.85rem)', gridAutoColumns: '0.85rem' }}
      >
        {cells.map((day, i) =>
          day ? (
            <div
              key={day.date}
              title={`${day.count} ${day.count === 1 ? 'activity' : 'activities'} on ${day.date}`}
              className={`rounded-sm ${LEVELS[level(day.count)]}`}
            />
          ) : (
            <div key={`pad-${i}`} />
          ),
        )}
      </div>
    </div>
  );
}