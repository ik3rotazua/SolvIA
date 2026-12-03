using SolvIA.Shared;

var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults("ItsmSimulator");

var app = builder.Build();
app.UseServiceDefaults();

app.Run();
