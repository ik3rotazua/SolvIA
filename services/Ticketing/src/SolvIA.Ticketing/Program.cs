using SolvIA.Shared;

var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults("Ticketing");

var app = builder.Build();
app.UseServiceDefaults();

app.Run();
