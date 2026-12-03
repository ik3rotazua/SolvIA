using SolvIA.Shared;

var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults("Realtime");

var app = builder.Build();
app.UseServiceDefaults();

app.Run();
